"use client"

import { useState } from "react"

/** What was on screen first, and whose it was. */
interface Seen {
    readonly scope: string
    readonly ids: ReadonlySet<string>
}

/**
 * Says of a thing whether it arrived after the first read, so it enters once. What stood there at the first read, or at the first
 * read of another person, never moves. `ids` is nothing until the data is read.
 */
export const useArrivals = (scope: string, ids: ReadonlyArray<string> | undefined): ((id: string) => boolean) => {
    const [first, setFirst] = useState<Seen | null>(null)
    if (ids !== undefined && first?.scope !== scope) setFirst({ scope, ids: new Set(ids) })
    return (id) => first?.scope === scope && !first.ids.has(id)
}
