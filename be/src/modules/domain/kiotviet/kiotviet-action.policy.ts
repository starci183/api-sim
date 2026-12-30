/** What the person at the screen does in the store: the cashier sells, the staff looks after customers and goods. */
import { KiotvietErrorCode } from "./errors/kiotviet.error"
import type { SimulationAction, SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { KiotVietCustomer, KiotVietStore } from "./kiotviet.contracts"
import { addCustomer, changeCustomer, removeCustomer } from "./kiotviet-customer-book.policy"
import { productEvent, sent, stockEvent } from "./kiotviet-event.policy"
import { kiotvietInput, kiotvietRefused } from "./kiotviet-input.policy"
import {
    cancelInvoice,
    completeOrder,
    isOpen,
    linesOf,
    sell,
    stockAt,
    takeOrder,
    type KiotVietDraft,
    type KiotVietMade,
} from "./kiotviet-sale.policy"
import {
    addCustomerSchema,
    cancelInvoiceSchema,
    changePriceSchema,
    completeOrderSchema,
    deleteCustomerSchema,
    editCustomerSchema,
    receiveStockSchema,
    sellSchema,
    takeOrderSchema,
} from "./kiotviet.schema"
import { totalOf } from "./kiotviet-totals.policy"
import { kiotvietWords } from "./kiotviet-words.policy"

type Context = SimulationContext<KiotVietStore>

interface Cart {
    /** The branch. */
    readonly branchId: string
    /** The product. */
    readonly productId: string
    /** How many. */
    readonly quantity: number
    /** The customer, when one is named. */
    readonly customerId?: string | undefined
}

/** What can be picked by its id. */
interface Identified {
    /** Its id. */
    readonly id: string
}

/** The refusal of each thing that is looked for by its id. */
const MISSING = {
    branch: KiotvietErrorCode.BranchMissing,
    customer: KiotvietErrorCode.CustomerMissing,
    order: KiotvietErrorCode.OrderMissing,
    invoice: KiotvietErrorCode.InvoiceMissing,
    product: KiotvietErrorCode.ProductMissing,
}

/** What an action answers: the webhooks it queued and the thing it wrote. */
const done = <Result>(deliveryIds: ReadonlyArray<SimulationDeliveryId>, result: Result) => ({
    deliveryIds: sent(deliveryIds),
    result,
})

/** What an action answers for a sale or an order. */
const written = <Document>({ document, deliveryIds }: KiotVietMade<Document>) => done(deliveryIds, document)

const found = <T extends Identified>(list: ReadonlyArray<T>, id: string, what: keyof typeof MISSING): T => {
    const thing = list.find((each) => each.id === id)
    if (!thing) throw kiotvietRefused(`There is no such ${what}.`, MISSING[what])
    return thing
}

const draftOf = ({ state }: Context, cart: Cart): KiotVietDraft => {
    found(state.branches, cart.branchId, "branch")
    if (cart.customerId) found(state.customers, cart.customerId, "customer")
    const lines = linesOf(state, [{ productId: cart.productId, quantity: cart.quantity }])
    if (!lines) throw kiotvietRefused("There is no such product.", KiotvietErrorCode.ProductMissing)
    return {
        branchId: cart.branchId,
        customerId: cart.customerId ?? null,
        soldById: state.users[0]?.id ?? "",
        lines,
        discount: 0,
        description: "",
    }
}

const sale = (input: unknown, context: Context) => {
    const shape =
        '{"branchId": number, "productId": number, "quantity": number, "customerId"?: number, "method"?: text}'
    const body = kiotvietInput(input, sellSchema, shape)
    const draft = draftOf(context, body)
    const amount = totalOf(draft)
    return written(sell(context, draft, { amount, method: body.method ?? "Cash", accountId: null }))
}

const order = (input: unknown, context: Context) => {
    if (context.settings.values.allowOrders === "false")
        throw kiotvietRefused(kiotvietWords("message.ordersOff"), KiotvietErrorCode.OrdersOff)
    const shape = '{"branchId": number, "productId": number, "quantity": number, "customerId"?: number}'
    const body = kiotvietInput(input, takeOrderSchema, shape)
    return written(takeOrder(context, draftOf(context, body)))
}

const complete = (input: unknown, context: Context) => {
    const { orderId } = kiotvietInput(input, completeOrderSchema, '{"orderId": number}')
    const open = found(context.state.orders, orderId, "order")
    if (!isOpen(open)) throw kiotvietRefused("This order is closed already.", KiotvietErrorCode.OrderClosed)
    return written(completeOrder(context, open, { method: "Cash", accountId: null }))
}

const cancel = (input: unknown, context: Context) => {
    const { invoiceId } = kiotvietInput(input, cancelInvoiceSchema, '{"invoiceId": number}')
    const invoice = found(context.state.invoices, invoiceId, "invoice")
    return done(cancelInvoice(context, invoice), invoice)
}

const add = (input: unknown, context: Context) => {
    const body = kiotvietInput(input, addCustomerSchema, '{"name": text, "contactNumber"?: text}')
    const { customer, deliveryIds } = addCustomer(context, body)
    return done(deliveryIds, customer)
}

/** Does something to one customer and answers with that customer. */
const onCustomer = (
    { state }: Context,
    customerId: string,
    work: (customer: KiotVietCustomer) => ReadonlyArray<SimulationDeliveryId>,
) => {
    const customer = found(state.customers, customerId, "customer")
    return done(work(customer), customer)
}

const edit = (input: unknown, context: Context) => {
    const body = kiotvietInput(input, editCustomerSchema, '{"customerId": number, "name"?: text}')
    return onCustomer(context, body.customerId, (customer) => changeCustomer(context, customer, body))
}

const remove = (input: unknown, context: Context) => {
    const { customerId } = kiotvietInput(input, deleteCustomerSchema, '{"customerId": number}')
    return onCustomer(context, customerId, (customer) => removeCustomer(context, customer))
}

const price = (input: unknown, context: Context) => {
    const body = kiotvietInput(input, changePriceSchema, '{"productId": number, "basePrice": number}')
    const product = found(context.state.products, body.productId, "product")
    product.basePrice = body.basePrice
    product.modifiedDate = context.now().toISOString()
    return done(productEvent(context, product), product)
}

const receive = (input: unknown, context: Context) => {
    const shape = '{"branchId": number, "productId": number, "quantity": number}'
    const body = kiotvietInput(input, receiveStockSchema, shape)
    found(context.state.branches, body.branchId, "branch")
    const product = found(context.state.products, body.productId, "product")
    stockAt(product, body.branchId).onHand += body.quantity
    product.modifiedDate = context.now().toISOString()
    return done(stockEvent(context, body.branchId, [product.id]), product)
}

/** The actions, with the ids of the sample store in their examples. */
export const KIOTVIET_ACTIONS: ReadonlyArray<SimulationAction<KiotVietStore>> = [
    {
        name: "sell",
        summary: "The cashier sells a product, takes the money and prints the invoice.",
        input: sellSchema,
        example: { branchId: "41001", productId: "5200001", quantity: 1, customerId: "9100001", method: "Cash" },
        run: sale,
    },
    {
        name: "cancel-invoice",
        summary: "The cashier cancels an invoice; the goods come back.",
        input: cancelInvoiceSchema,
        example: { invoiceId: "6300001" },
        run: cancel,
    },
    {
        name: "take-order",
        summary: "The staff takes an order; the goods are set aside.",
        input: takeOrderSchema,
        example: { branchId: "41001", productId: "5200002", quantity: 1, customerId: "9100002" },
        run: order,
    },
    {
        name: "complete-order",
        summary: "The customer takes an order: it becomes a paid invoice.",
        input: completeOrderSchema,
        example: { orderId: "6500001" },
        run: complete,
    },
    {
        name: "add-customer",
        summary: "The staff adds a customer.",
        input: addCustomerSchema,
        example: { name: kiotvietWords("example.customer"), contactNumber: "0900000303" },
        run: add,
    },
    {
        name: "edit-customer",
        summary: "The staff changes a customer.",
        input: editCustomerSchema,
        example: { customerId: "9100001", comments: kiotvietWords("example.note") },
        run: edit,
    },
    {
        name: "delete-customer",
        summary: "The staff deletes a customer.",
        input: deleteCustomerSchema,
        example: { customerId: "9100002" },
        run: remove,
    },
    {
        name: "change-price",
        summary: "The staff changes the price of a product.",
        input: changePriceSchema,
        example: { productId: "5200001", basePrice: 95000 },
        run: price,
    },
    {
        name: "receive-stock",
        summary: "Goods arrive at a branch.",
        input: receiveStockSchema,
        example: { branchId: "41001", productId: "5200001", quantity: 10 },
        run: receive,
    },
]
