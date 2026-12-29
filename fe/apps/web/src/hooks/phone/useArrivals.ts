"use client"

import { useState } from "react"
import { useLiveLinkStore } from "@/hooks/zustand/live-link"

/** What was on screen when the changes began to come in, and whose it was. */
interface Seen {
    readonly scope: string
    /** Which time in a row the reads had caught up with the stream of changes. */
    readonly round: number
    readonly ids: ReadonlySet<string>
}

/**
 * Says of a thing whether it arrived while the reader was looking, so it enters once. What stood there at the first read,
 * at the first read of another person, or after a stream that broke came back, never moves. `ids` is nothing until the
 * data is read.
 */
export const useArrivals = (scope: string, ids: ReadonlyArray<string> | undefined): ((id: string) => boolean) => {
    const isLive = useLiveLinkStore((link) => link.isLive)
    const round = useLiveLinkStore((link) => link.round)
    const [first, setFirst] = useState<Seen | null>(null)
    const isKnown = first?.scope === scope && first.round === round
    if (isLive && !isKnown && ids !== undefined) setFirst({ scope, round, ids: new Set(ids) })
    return (id) => isLive && isKnown && !first.ids.has(id)
}
