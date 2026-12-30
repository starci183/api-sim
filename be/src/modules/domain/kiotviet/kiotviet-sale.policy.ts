/** Selling and ordering: the invoice, the order, the stock and the webhooks they cause, for the API and the screen. */
import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type {
    KiotVietInvoice,
    KiotVietLine,
    KiotVietMethod,
    KiotVietOrder,
    KiotVietPayment,
    KiotVietProduct,
    KiotVietStock,
    KiotVietStore,
} from "./kiotviet.contracts"
import { customerEvent, invoiceEvent, orderEvent, stockEvent } from "./kiotviet-event.policy"
import { totalOf } from "./kiotviet-totals.policy"

type Context = SimulationContext<KiotVietStore>

const FIRST_INVOICE = 6_300_000
const FIRST_ORDER = 6_500_000
const FIRST_PAYMENT = 7_400_000
const CODE_DIGITS = 6
// the sample holds the first ids, so new ones start past them
const SEEDED = 10
const DONE = 1
const CANCELLED = 2
const ORDER_OPEN: ReadonlySet<number> = new Set([1, 2])
const ORDER_DONE = 3
const ORDER_CANCELLED = 4

/** What a sale or an order is made of. */
export interface KiotVietDraft {
    /** The branch. */
    readonly branchId: string
    /** The customer, when one is named. */
    readonly customerId: string | null
    /** The person who sold. */
    readonly soldById: string
    /** What was bought. */
    readonly lines: Array<KiotVietLine>
    /** What is taken off. */
    readonly discount: number
    /** A note. */
    readonly description: string
    /** When it was bought. */
    readonly purchaseDate?: string | null | undefined
}

/** How the money of a sale was taken. */
export interface KiotVietTaken {
    /** The money in VND. */
    readonly amount: number
    /** How it was paid. */
    readonly method: KiotVietMethod
    /** The bank account it went to, when there is one. */
    readonly accountId: string | null
}

/** What a write made and the webhooks it queued. */
export interface KiotVietMade<Document> {
    /** The invoice or the order. */
    readonly document: Document
    /** The webhooks it queued. */
    readonly deliveryIds: Array<SimulationDeliveryId>
}

/** A line as a caller writes it. */
export interface KiotVietLineInput {
    /** The product. */
    readonly productId?: string | null | undefined
    /** The code, when no id is given. */
    readonly productCode?: string | null | undefined
    /** How many. */
    readonly quantity: number
    /** The price of one piece. */
    readonly price?: number | null | undefined
    /** What is taken off. */
    readonly discount?: number | null | undefined
    /** A note on the line. */
    readonly note?: string | null | undefined
}

/** The lines with their products found, at the product's price when none is given; null when a product is not there. */
export const linesOf = (state: KiotVietStore, inputs: ReadonlyArray<KiotVietLineInput>): Array<KiotVietLine> | null => {
    const lines = inputs.map((input) => {
        const product = state.products.find((each) =>
            input.productId ? each.id === input.productId : each.code === input.productCode,
        )
        if (!product) return null
        return {
            productId: product.id,
            quantity: input.quantity,
            price: input.price ?? product.basePrice,
            discount: input.discount ?? 0,
            note: input.note ?? null,
        }
    })
    return lines.every((line) => line !== null) ? lines : null
}

/** What a product holds at a branch; a product that was never there starts at nothing. */
export const stockAt = (product: KiotVietProduct, branchId: string): KiotVietStock => {
    const found = product.stock.find((each) => each.branchId === branchId)
    if (found) return found
    const made: KiotVietStock = { branchId, onHand: 0, reserved: 0, cost: 0 }
    product.stock.push(made)
    return made
}

/** Moves the stock of the lines at a branch. */
const move = (
    context: Context,
    branchId: string,
    lines: ReadonlyArray<KiotVietLine>,
    by: "onHand" | "reserved",
    sign: 1 | -1,
): void => {
    for (const line of lines) {
        const product = context.state.products.find((each) => each.id === line.productId)
        if (!product) continue
        stockAt(product, branchId)[by] += sign * line.quantity
        product.modifiedDate = context.now().toISOString()
    }
}

/** The goods of one branch a write touched. */
type Touched = Pick<KiotVietDraft, "branchId" | "lines">

const stockOf = (context: Context, { branchId, lines }: Touched) =>
    stockEvent(
        context,
        branchId,
        lines.map((line) => line.productId),
    )

/** `customer.update`, since the totals of the customer changed; assumed. */
const totalsOf = (context: Context, customerId: string | null): Array<SimulationDeliveryId> => {
    const customer = context.state.customers.find((each) => each.id === customerId)
    if (!customer) return []
    customer.modifiedDate = context.now().toISOString()
    return customerEvent(context, customer)
}

const summaryOf = (context: Context, code: string, customerId: string | null): string => {
    const customer = context.state.customers.find((each) => each.id === customerId)
    return customer ? `${code} · ${customer.name}` : code
}

/** A receipt of the next number. */
export const receiptOf = (context: Context, taken: KiotVietTaken, code: string): KiotVietPayment => {
    const id = context.nextNumber("payment", FIRST_PAYMENT + SEEDED)
    return { ...taken, id: String(id), code: `TT${code}`, transDate: context.now().toISOString() }
}

const base = (context: Context, draft: KiotVietDraft, sequence: string, first: number, prefix: string) => {
    const id = context.nextNumber(sequence, first + SEEDED)
    const code = `${prefix}${String(id - first).padStart(CODE_DIGITS, "0")}`
    const at = context.now().toISOString()
    return {
        id: String(id),
        code,
        summary: summaryOf(context, code, draft.customerId),
        branchId: draft.branchId,
        customerId: draft.customerId,
        soldById: draft.soldById,
        lines: draft.lines,
        discount: draft.discount,
        description: draft.description,
        purchaseDate: draft.purchaseDate ? new Date(draft.purchaseDate).toISOString() : at,
        createdDate: at,
        modifiedDate: at,
    }
}

/** A sale: the invoice with its receipt, the goods leave the branch, the customer's totals change. */
export const sell = (
    context: Context,
    draft: KiotVietDraft,
    taken: KiotVietTaken | null,
    orderId: string | null = null,
): KiotVietMade<KiotVietInvoice> => {
    const made = base(context, draft, "invoice", FIRST_INVOICE, "HD")
    const payments = taken && taken.amount > 0 ? [receiptOf(context, taken, made.code)] : []
    const invoice: KiotVietInvoice = { ...made, status: DONE, orderId, payments }
    context.state.invoices.push(invoice)
    move(context, invoice.branchId, invoice.lines, "onHand", -1)
    const deliveryIds = [
        ...invoiceEvent(context, invoice),
        ...stockOf(context, invoice),
        ...totalsOf(context, invoice.customerId),
    ]
    return { document: invoice, deliveryIds }
}

/** Cancels an invoice: status 2, the goods come back; with `isVoidPayment` its receipts go too. */
export const cancelInvoice = (
    context: Context,
    invoice: KiotVietInvoice,
    isVoidPayment = true,
): Array<SimulationDeliveryId> => {
    if (invoice.status === CANCELLED) return []
    invoice.status = CANCELLED
    if (isVoidPayment) invoice.payments = []
    invoice.modifiedDate = context.now().toISOString()
    move(context, invoice.branchId, invoice.lines, "onHand", 1)
    return [...invoiceEvent(context, invoice), ...stockOf(context, invoice), ...totalsOf(context, invoice.customerId)]
}

/** An order: the goods are set aside, nothing is sold yet. */
export const takeOrder = (context: Context, draft: KiotVietDraft, paid = 0): KiotVietMade<KiotVietOrder> => {
    const order: KiotVietOrder = {
        ...base(context, draft, "order", FIRST_ORDER, "DH"),
        status: DONE,
        totalPayment: paid,
    }
    context.state.orders.push(order)
    move(context, order.branchId, order.lines, "reserved", 1)
    return { document: order, deliveryIds: [...orderEvent(context, order), ...stockOf(context, order)] }
}

/** True while an order can still change. */
export const isOpen = ({ status }: KiotVietOrder): boolean => ORDER_OPEN.has(status)

/** Replaces the lines of an open order and tells of it. */
export const changeOrder = (
    context: Context,
    order: KiotVietOrder,
    lines: Array<KiotVietLine> | null,
): Array<SimulationDeliveryId> => {
    order.modifiedDate = context.now().toISOString()
    if (!lines) return orderEvent(context, order)
    const before = order.lines
    move(context, order.branchId, before, "reserved", -1)
    order.lines = lines
    move(context, order.branchId, lines, "reserved", 1)
    return [
        ...orderEvent(context, order),
        ...stockOf(context, { branchId: order.branchId, lines: [...before, ...lines] }),
    ]
}

/** Turns an open order into an invoice with its receipt for what is still to pay. */
export const completeOrder = (
    context: Context,
    order: KiotVietOrder,
    taken: Pick<KiotVietTaken, "method" | "accountId">,
): KiotVietMade<KiotVietInvoice> => {
    move(context, order.branchId, order.lines, "reserved", -1)
    order.status = ORDER_DONE
    order.totalPayment = totalOf(order)
    order.modifiedDate = context.now().toISOString()
    const told = orderEvent(context, order)
    const draft = { ...order, lines: order.lines.map((line) => ({ ...line })), purchaseDate: null }
    const { document, deliveryIds } = sell(context, draft, { ...taken, amount: order.totalPayment }, order.id)
    return { document, deliveryIds: [...told, ...deliveryIds] }
}

/** Cancels an open order: the goods are free again. */
export const cancelOrder = (context: Context, order: KiotVietOrder): Array<SimulationDeliveryId> => {
    move(context, order.branchId, order.lines, "reserved", -1)
    order.status = ORDER_CANCELLED
    order.modifiedDate = context.now().toISOString()
    return [...orderEvent(context, order), ...stockOf(context, order)]
}
