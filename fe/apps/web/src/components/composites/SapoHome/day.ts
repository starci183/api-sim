import type { SapoStateData } from "@/modules/types"

/** The revenue of one hour of the day. */
export interface SapoHourPoint {
    readonly hour: number
    readonly value: number
}

/** What the overview says of one day. */
export interface SapoDay {
    readonly orders: number
    readonly revenue: number
    readonly average: number
    readonly items: number
    readonly points: ReadonlyArray<SapoHourPoint>
    readonly unpaid: number
    readonly unapproved: number
    readonly waiting: number
}

/** The figures of one day for the home screen, and the revenue of each hour for its chart; no orders, no line. */
export const sapoDay = (data: SapoStateData | null, day: Date): SapoDay => {
    const orders = (data?.orders ?? []).filter(
        (order) => order.cancelled_on === null && new Date(order.created_on).toDateString() === day.toDateString(),
    )
    const revenue = orders.reduce((sum, order) => sum + Number(order.total_price), 0)
    const hours = orders.map((order) => new Date(order.created_on).getHours())
    return {
        orders: orders.length,
        revenue,
        average: orders.length === 0 ? 0 : revenue / orders.length,
        items: orders.flatMap((order) => order.line_items).reduce((sum, line) => sum + line.quantity, 0),
        points: [...new Set(hours)]
            .toSorted((left, right) => left - right)
            .map((hour) => ({
                hour,
                value: orders
                    .filter((order) => new Date(order.created_on).getHours() === hour)
                    .reduce((sum, order) => sum + Number(order.total_price), 0),
            })),
        unpaid: orders.filter((order) => order.financial_status === "pending").length,
        unapproved: orders.filter((order) => !order.confirmed).length,
        waiting: orders.filter((order) => order.confirmed && order.fulfillment_status === null).length,
    }
}
