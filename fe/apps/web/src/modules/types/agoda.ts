/** One booking on the hotel's desk. */
export interface AgodaDeskRow {
    readonly id: string
    readonly title: string
    readonly detail: string
    /** The last thing said about it, or an empty string while nothing was. */
    readonly note: string
    readonly status: string
    readonly tone: "success" | "warning" | "danger"
    readonly isNew: boolean
}
