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
