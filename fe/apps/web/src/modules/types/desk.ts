/** One voucher on the accountant's desk, already written in the reader's language. */
export interface MisaDeskRow {
    readonly id: string
    readonly title: string
    readonly detail: string
    /** The number the accounting book gave it, or why it failed; an empty string while neither exists. */
    readonly outcome: string
    readonly status: string
    readonly tone: "success" | "warning" | "danger"
    readonly isNew: boolean
}
