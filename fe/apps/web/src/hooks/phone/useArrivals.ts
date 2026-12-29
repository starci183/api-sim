"use client"

import { useState } from "react"
import { useLiveLinkStore } from "@/hooks/zustand/live-link"

/** Which things came while the screen was open: what stood at the first read is never new, so nothing moves on load. */
export interface Arrivals {
    readonly isNew: (id: string) => boolean
    /** The thing has moved in; it does not move again. */
    readonly settle: (id: string) => void
}

/** What was on screen when the changes began to come in, and whose it was. */
interface Seen {
    readonly scope: string
    /** Which time in a row the reads had caught up with the stream of changes. */
    readonly round: number
    readonly ids: ReadonlySet<string>
}

/**
 * Watches the keys of a list, so a thing that comes while the reader looks enters once. What stood there at the first read, at the
 * first read of another scope (another shop, another person), or after a stream that broke came back, never moves. `ids` is
 * undefined until the list is read.
 */
export const useArrivals = (scope: string, ids: ReadonlyArray<string> | undefined): Arrivals => {
    const isLive = useLiveLinkStore((link) => link.isLive)
    const round = useLiveLinkStore((link) => link.round)
    const [seen, setSeen] = useState<Seen>()
    const isKnown = seen?.scope === scope && seen.round === round
    if (isLive && !isKnown && ids !== undefined) setSeen({ scope, round, ids: new Set(ids) })
    return {
        isNew: (id) => isLive && isKnown && !seen.ids.has(id),
        settle: (id) =>
            setSeen((before) => (before === undefined ? before : { ...before, ids: new Set([...before.ids, id]) })),
    }
}
