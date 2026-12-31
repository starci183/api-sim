import { MisaErrorCode } from "./errors/misa.error"
import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { MisaEntry, MisaRequest, MisaStore } from "./misa.contracts"
import { MISA_MESSAGES } from "./messages/misa.messages"
import { addDebt, applyBooking, moveStock } from "./misa-booking.policy"
import { catalogueOf, putEntry, removeEntry } from "./misa-catalogue.policy"
import { misaGuid } from "./misa-format.policy"
import { misaInput, misaRefused } from "./misa-input.policy"
import {
    misaAddBankAccountSchema,
    misaAddCustomerSchema,
    misaAddItemSchema,
    misaBookSchema,
    misaConnectionSchema,
    misaDebtSchema,
    misaEditCustomerSchema,
    misaEditItemSchema,
    misaFailSchema,
    misaNextSchema,
    misaRemoveCustomerSchema,
    misaRemoveItemSchema,
    misaStockSchema,
    type MisaRecord,
} from "./misa.schema"

const FIRST_VOUCHER = 30
const CODE_DIGITS = 4
const example = (key: string): string => MISA_MESSAGES.vi[key] ?? ""

/** No action calls the app: MISA's callback answers the app's own requests only. */
const done = (result: unknown) => ({ deliveryIds: [], result })

const requestOf = (state: MisaStore, id: string): MisaRequest => {
    const found = state.requests.find((request) => request.id === id)
    if (!found) throw misaRefused("There is no request with this id.", MisaErrorCode.RequestMissing)
    return found
}

const entryOf = (entries: ReadonlyArray<MisaEntry>, id: string): MisaEntry => {
    const found = entries.find((entry) => entry.id === id)
    if (!found) throw misaRefused("There is no such entry in the books.", MisaErrorCode.EntryMissing)
    return found
}

const book = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { orgRefid } = misaInput(input, misaBookSchema, '{"orgRefid": text}')
    const request = requestOf(context.state, orgRefid)
    if (request.status === 1) return done(request)
    const number = context.nextNumber("voucher", FIRST_VOUCHER)
    Object.assign(request, {
        status: 1,
        refNoFinance: `BH${String(number).padStart(CODE_DIGITS + 1, "0")}`,
        errorCode: "",
        errorMessage: "",
    })
    applyBooking(context, request, 1)
    return done(request)
}

const failBooking = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { orgRefid, reason } = misaInput(input, misaFailSchema, '{"orgRefid": text, "reason"?: text}')
    const request = requestOf(context.state, orgRefid)
    if (request.status === 1)
        throw misaRefused("This request is booked; delete its voucher first.", MisaErrorCode.RequestBooked)
    Object.assign(request, { status: 3, errorCode: "Exception", errorMessage: reason ?? example("example.failure") })
    return done(request)
}

const unbook = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { orgRefid } = misaInput(input, misaBookSchema, '{"orgRefid": text}')
    const request = requestOf(context.state, orgRefid)
    if (request.status !== 1) throw misaRefused("This request has no voucher.", MisaErrorCode.VoucherMissing)
    applyBooking(context, request, -1)
    // guess: the status after the accountant deletes the voucher is not documented
    Object.assign(request, { status: 0, refNoFinance: "" })
    return done(request)
}

const code = (prefix: string, context: SimulationContext<MisaStore>, sequence: string, first: number): string =>
    `${prefix}${String(context.nextNumber(sequence, first)).padStart(CODE_DIGITS, "0")}`

const addCustomer = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { name, phone } = misaInput(input, misaAddCustomerSchema, '{"name": text, "phone"?: text}')
    const id = misaGuid("customer", context.randomHex(16))
    return done(
        putEntry(context, "1", id, {
            account_object_id: id,
            account_object_code: code("KH", context, "customer", 3),
            account_object_name: name,
            account_object_type: 0,
            is_customer: true,
            is_vendor: false,
            is_employee: false,
            inactive: false,
            branch_id: context.state.branchId,
            mobile: phone ?? "",
        }),
    )
}

const addBankAccount = (input: unknown, context: SimulationContext<MisaStore>) => {
    const shape = '{"number": text, "bankName": text, "holder"?: text, "branchName"?: text}'
    const { number, bankName, holder, branchName } = misaInput(input, misaAddBankAccountSchema, shape)
    if (catalogueOf(context.state, "8").some((entry) => entry.data.bank_account_number === number))
        throw misaRefused("The books already have this bank account.")
    const id = misaGuid("bank", context.randomHex(16))
    return done(
        putEntry(context, "8", id, {
            bank_account_id: id,
            bank_account_number: number,
            account_holder: holder ?? context.state.companyName,
            bank_name: bankName,
            bank_branch_name: branchName ?? "",
            branch_id: context.state.branchId,
            inactive: false,
        }),
    )
}

/** Changes the name, and the other field when it is given, of an entry the books hold. */
const rename = (context: SimulationContext<MisaStore>, type: "1" | "2", id: string, fields: MisaRecord) => {
    entryOf(type === "1" ? context.state.objects : context.state.items, id)
    const given = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
    return done(putEntry(context, type, id, given))
}

const editCustomer = (input: unknown, context: SimulationContext<MisaStore>) => {
    const shape = '{"customerId": text, "name": text, "phone"?: text}'
    const { customerId, name, phone } = misaInput(input, misaEditCustomerSchema, shape)
    return rename(context, "1", customerId, { account_object_name: name, mobile: phone })
}

const addItem = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { name, price = 0 } = misaInput(input, misaAddItemSchema, '{"name": text, "price"?: number}')
    const id = misaGuid("item", context.randomHex(16))
    return done(
        putEntry(context, "2", id, {
            inventory_item_id: id,
            inventory_item_code: code("VT", context, "item", 0),
            inventory_item_name: name,
            inventory_item_type: 0,
            sale_price1: price,
            unit_price: price,
            tax_rate: 10,
            inactive: false,
            branch_id: context.state.branchId,
        }),
    )
}

const editItem = (input: unknown, context: SimulationContext<MisaStore>) => {
    const shape = '{"itemId": text, "name": text, "price"?: number}'
    const { itemId, name, price } = misaInput(input, misaEditItemSchema, shape)
    return rename(context, "2", itemId, { inventory_item_name: name, sale_price1: price })
}

const removeCustomer = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { customerId } = misaInput(input, misaRemoveCustomerSchema, '{"customerId": text}')
    if (!removeEntry(context, "1", customerId))
        throw misaRefused("There is no such entry in the books.", MisaErrorCode.EntryMissing)
    return done({ id: customerId })
}

const removeItem = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { itemId } = misaInput(input, misaRemoveItemSchema, '{"itemId": text}')
    if (!removeEntry(context, "2", itemId))
        throw misaRefused("There is no such entry in the books.", MisaErrorCode.EntryMissing)
    return done({ id: itemId })
}

const debt = (input: unknown, context: SimulationContext<MisaStore>) => {
    const shape = '{"customerId": text, "amount": number, "side"?: receivable|payable}'
    const { customerId, amount, side } = misaInput(input, misaDebtSchema, shape)
    entryOf(context.state.objects, customerId)
    addDebt(context, customerId, side === "payable" ? 1 : 0, amount)
    return done({ id: customerId })
}

const stockMove = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { itemId, quantity } = misaInput(input, misaStockSchema, '{"itemId": text, "quantity": number}')
    entryOf(context.state.items, itemId)
    moveStock(context, itemId, quantity)
    return done({ id: itemId })
}

const connection = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { connected } = misaInput(input, misaConnectionSchema, '{"connected": true or false}')
    context.state.connected = connected
    return done({ connected })
}

const nextProcessing = (input: unknown, context: SimulationContext<MisaStore>) => {
    const { outcome } = misaInput(input, misaNextSchema, '{"outcome": normal|fail|lose-callback}')
    context.state.failNext = outcome === "fail"
    context.state.loseNext = outcome === "lose-callback"
    return done({ outcome })
}

const REQUEST_ID = "the id of a request the app sent"

/** What the accountant and the administrator do in AMIS. */
export const MISA_ACTIONS: ReadonlyArray<SimulationAction<MisaStore>> = [
    {
        name: "book",
        summary: "The accountant books a request the app sent: it becomes a voucher.",
        input: misaBookSchema,
        example: { orgRefid: REQUEST_ID },
        run: book,
    },
    {
        name: "fail-booking",
        summary: "The accountant cannot book a request.",
        input: misaFailSchema,
        example: { orgRefid: REQUEST_ID, reason: example("example.failure") },
        run: failBooking,
    },
    {
        name: "unbook",
        summary: "The accountant deletes the voucher made from a request.",
        input: misaBookSchema,
        example: { orgRefid: REQUEST_ID },
        run: unbook,
    },
    {
        name: "add-customer",
        summary: "The accountant adds a customer to the books.",
        input: misaAddCustomerSchema,
        example: { name: example("example.customer"), phone: "0900000009" },
        run: addCustomer,
    },
    {
        name: "add-bank-account",
        summary: "The accountant adds a bank account to the books.",
        input: misaAddBankAccountSchema,
        example: { number: "0000000009", bankName: example("seed.bankFirst") },
        run: addBankAccount,
    },
    {
        name: "edit-customer",
        summary: "The accountant changes a customer or supplier.",
        input: misaEditCustomerSchema,
        example: { customerId: "the id of a customer", name: example("example.customer") },
        run: editCustomer,
    },
    {
        name: "remove-customer",
        summary: "The accountant removes a customer or supplier.",
        input: misaRemoveCustomerSchema,
        example: { customerId: "the id of a customer" },
        run: removeCustomer,
    },
    {
        name: "add-item",
        summary: "The accountant adds an item to the books.",
        input: misaAddItemSchema,
        example: { name: example("example.item"), price: 120_000 },
        run: addItem,
    },
    {
        name: "edit-item",
        summary: "The accountant changes an item.",
        input: misaEditItemSchema,
        example: { itemId: "the id of an item", name: example("example.item") },
        run: editItem,
    },
    {
        name: "remove-item",
        summary: "The accountant removes an item.",
        input: misaRemoveItemSchema,
        example: { itemId: "the id of an item" },
        run: removeItem,
    },
    {
        name: "debt",
        summary: "A sale on credit or a payment is booked, so what is owed changes.",
        input: misaDebtSchema,
        example: { customerId: "the id of a customer", amount: 250_000, side: "receivable" },
        run: debt,
    },
    {
        name: "stock-move",
        summary: "Stock comes in or goes out of the warehouse.",
        input: misaStockSchema,
        example: { itemId: "the id of an item", quantity: 5 },
        run: stockMove,
    },
    {
        name: "connection",
        summary: "The administrator cuts the app off, or connects it again.",
        input: misaConnectionSchema,
        example: { connected: false },
        run: connection,
    },
    {
        name: "next-processing",
        summary: "Sets whether the next request fails, or its callback is lost.",
        input: misaNextSchema,
        example: { outcome: "fail" },
        run: nextProcessing,
    },
]
