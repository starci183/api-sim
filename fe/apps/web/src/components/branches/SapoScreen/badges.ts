import type { BadgeTone } from "@starci/grammar/common"
import type { SapoStateOrder } from "@/modules/types"

/** A badge of a row: its words and its colour. A `warning` one waits for somebody and carries the ring. */
export interface SapoOrderBadge {
    readonly word: string
    readonly tone: BadgeTone
}

/** What an order's third line says. */
export const badgesOf = (order: SapoStateOrder): ReadonlyArray<SapoOrderBadge> => {
    if (order.cancelled_on !== null) return [{ word: "stage.cancelled", tone: "danger" }]
    if (order.financial_status === "refunded") return [{ word: "stage.refunded", tone: "muted" }]
    const isPaid = order.financial_status === "paid"
    const isSent = order.fulfillment_status !== null
    if (isPaid && isSent) return [{ word: "done", tone: "muted" }]
    return [
        ...(isPaid ? [] : [{ word: "unpaidBadge", tone: "warning" } as const]),
        ...(isSent ? [] : [{ word: order.confirmed ? "unsent" : "unapproved", tone: "warning" } as const]),
    ]
}
