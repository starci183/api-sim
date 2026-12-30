import { sapoDate, sapoShopTime, sapoShortDay } from "@/components/branches/SapoScreen"
import type { SapoStateData, SapoStateOrder } from "@/modules/types"

/** The spans the overview can read. */
export type SapoSpan = "today" | "week" | "month"

/** The revenue of one hour or day of the span. */
export interface SapoPoint {
    readonly label: string
    readonly value: number
}

/** What the overview says of a span, and what waits in the whole shop. */
export interface SapoFigures {
    readonly when: string
    readonly orders: number
    readonly revenue: number
    readonly average: number
    readonly items: number
    readonly points: ReadonlyArray<SapoPoint>
    readonly unpaid: number
    readonly unapproved: number
    readonly waiting: number
}

const DAY = 86_400_000

/** The number of the day in the shop's calendar. */
const dayOf = (at: Date): number => Math.floor(at.getTime() / DAY)

/** The first day of the span that ends today; a week starts on Monday. */
const firstDay = (span: SapoSpan, today: Date): number => {
    if (span === "today") return dayOf(today)
    if (span === "week") return dayOf(today) - ((today.getUTCDay() + 6) % 7)
    return dayOf(today) - today.getUTCDate() + 1
}

const sumOf = (orders: ReadonlyArray<SapoStateOrder>): number =>
    orders.reduce((sum, order) => sum + Number(order.total_price), 0)

/** One point an hour of today, or one a day of a longer span, up to now: the line ends where the clock stands. */
const pointsOf = (span: SapoSpan, today: Date, orders: ReadonlyArray<SapoStateOrder>): ReadonlyArray<SapoPoint> => {
    const made = orders.map((order) => ({ order, at: sapoShopTime(order.created_on) }))
    if (span === "today") {
        return Array.from({ length: today.getUTCHours() + 1 }, (_, hour) => ({
            label: `${hour}h`,
            value: sumOf(made.filter((each) => each.at.getUTCHours() === hour).map((each) => each.order)),
        }))
    }
    const first = firstDay(span, today)
    return Array.from({ length: dayOf(today) - first + 1 }, (_, index) => ({
        label: sapoShortDay(new Date((first + index) * DAY)),
        value: sumOf(made.filter((each) => dayOf(each.at) === first + index).map((each) => each.order)),
    }))
}

/** The figures of a span for the home screen. */
export const sapoFigures = (data: SapoStateData | null, span: SapoSpan, now: number): SapoFigures => {
    const today = sapoShopTime(now)
    const first = firstDay(span, today)
    const live = (data?.orders ?? []).filter((order) => order.cancelled_on === null)
    const orders = live.filter((order) => dayOf(sapoShopTime(order.created_on)) >= first)
    const revenue = sumOf(orders)
    return {
        when: span === "today" ? sapoDate(today) : `${sapoShortDay(new Date(first * DAY))} - ${sapoDate(today)}`,
        orders: orders.length,
        revenue,
        average: orders.length === 0 ? 0 : revenue / orders.length,
        items: orders.flatMap((order) => order.line_items).reduce((sum, line) => sum + line.quantity, 0),
        points: pointsOf(span, today, orders),
        unpaid: live.filter((order) => order.financial_status === "pending").length,
        unapproved: live.filter((order) => !order.confirmed).length,
        waiting: live.filter((order) => order.confirmed && order.fulfillment_status === null).length,
    }
}
