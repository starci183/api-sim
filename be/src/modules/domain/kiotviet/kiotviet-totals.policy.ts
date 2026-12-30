import type { KiotVietDocument, KiotVietInvoice, KiotVietStore } from "./kiotviet.contracts"

const POINT_VND = 10_000
const CANCELLED = 2

/** What the lines come to, their own discounts and the document's taken off. */
export const totalOf = ({ lines, discount }: Pick<KiotVietDocument, "lines" | "discount">): number =>
    lines.reduce((sum, line) => sum + line.quantity * (line.price - line.discount), 0) - discount

/** What has been paid on an invoice. */
export const paidOf = ({ payments }: Pick<KiotVietInvoice, "payments">): number =>
    payments.reduce((sum, payment) => sum + payment.amount, 0)

/** The money of one customer, from the invoices that stand. */
export interface KiotVietAccountTotals {
    /** What is still owed. */
    readonly debt: number
    /** What the invoices come to. */
    readonly totalInvoiced: number
    /** The same, returns taken off. */
    readonly totalRevenue: number
    /** The points collected. */
    readonly totalPoint: number
}

/** The totals of a customer; the rate of the points is the simulator's own. */
export const accountOf = ({ invoices }: KiotVietStore, customerId: string): KiotVietAccountTotals => {
    const standing = invoices.filter((each) => each.customerId === customerId && each.status !== CANCELLED)
    const total = standing.reduce((sum, each) => sum + totalOf(each), 0)
    const paid = standing.reduce((sum, each) => sum + paidOf(each), 0)
    return {
        debt: total - paid,
        totalInvoiced: total,
        totalRevenue: total,
        totalPoint: Math.floor(total / POINT_VND),
    }
}
