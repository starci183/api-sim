import { isRecord } from "@modules/platform/primitives"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { MisaEntry, MisaRequest, MisaStore } from "./misa.contracts"

/** The voucher types whose booking changes what the books say: a sale, and the two kinds of money received. */
const SALE = 13
const RECEIPTS: ReadonlySet<number> = new Set([1, 5])

const amountOf = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0)

const linesOf = (voucher: Readonly<Record<string, unknown>>): Array<Record<string, unknown>> =>
    Array.isArray(voucher.detail)
        ? voucher.detail.filter((line): line is Record<string, unknown> => isRecord(line))
        : []

const objectOf = (state: MisaStore, voucher: Readonly<Record<string, unknown>>): MisaEntry | undefined =>
    state.objects.find(
        ({ id, data }) =>
            id === voucher.account_object_id ||
            (voucher.account_object_code !== undefined && data.account_object_code === voucher.account_object_code),
    )

/** Adds to what a person owes the shop (side 0) or is owed by it (side 1). */
export const addDebt = (
    context: SimulationContext<MisaStore>,
    accountObjectId: string,
    side: 0 | 1,
    amount: number,
): void => {
    const modifiedAt = context.now().toISOString()
    const found = context.state.debts.find((debt) => debt.accountObjectId === accountObjectId && debt.side === side)
    if (!found)
        context.state.debts.push({ accountObjectId, side, debtAmount: amount, invoiceDebtAmount: 0, modifiedAt })
    else {
        found.debtAmount += amount
        found.modifiedAt = modifiedAt
    }
}

/** Moves stock of an item in the first warehouse that holds it. */
export const moveStock = (context: SimulationContext<MisaStore>, itemId: string, quantity: number): void => {
    const modifiedAt = context.now().toISOString()
    const price = amountOf(context.state.items.find((item) => item.id === itemId)?.data.unit_price)
    const found = context.state.stock.find((each) => each.itemId === itemId)
    if (found) {
        found.quantity += quantity
        found.amount += quantity * price
        found.modifiedAt = modifiedAt
        return
    }
    const stockId = context.state.others["3"]?.[0]?.id ?? ""
    context.state.stock.push({ itemId, stockId, quantity, amount: quantity * price, modifiedAt })
}

/** What booking a voucher does to debts and stock; `sign` -1 takes it back. */
export const applyBooking = (context: SimulationContext<MisaStore>, request: MisaRequest, sign: 1 | -1): void => {
    const { voucher, voucherType } = request
    const object = objectOf(context.state, voucher)
    const lines = linesOf(voucher)
    const total = amountOf(voucher.total_amount) || lines.reduce((sum, line) => sum + amountOf(line.amount), 0)
    if (object && voucherType === SALE) addDebt(context, object.id, 0, sign * total)
    if (object && RECEIPTS.has(voucherType)) addDebt(context, object.id, 0, -sign * total)
    if (voucherType !== SALE || voucher.is_sale_with_outward !== true) return
    for (const line of lines) {
        const item = context.state.items.find(
            ({ id, data }) => id === line.inventory_item_id || data.inventory_item_code === line.inventory_item_code,
        )
        if (item) moveStock(context, item.id, -sign * (amountOf(line.main_quantity) || amountOf(line.quantity)))
    }
}
