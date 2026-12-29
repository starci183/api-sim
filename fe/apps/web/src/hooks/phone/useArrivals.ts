"use client"

import { useState } from "react"

/** Which things came while the screen was open: what stood at the first read is never new, so nothing moves on load. */
export interface Arrivals {
    readonly isNew: (id: string) => boolean
    /** The thing has moved in; it does not move again. */
    readonly settle: (id: string) => void
}

/** What stood at the first read of one list. */
interface Seen {
    readonly scope: string
    readonly ids: ReadonlySet<string>
}

/**
 * Watches the keys of a list; `ids` is undefined until the list is first read. `scope` names whose list it is: another
 * shop's, or another account's, starts anew.
 */
export const useArrivals = (scope: string, ids: ReadonlyArray<string> | undefined): Arrivals => {
    const [seen, setSeen] = useState<Seen>()
    if (ids !== undefined && seen?.scope !== scope) setSeen({ scope, ids: new Set(ids) })
    return {
        isNew: (id) => seen?.scope === scope && !seen.ids.has(id),
        settle: (id) =>
            setSeen((before) => (before === undefined ? before : { ...before, ids: new Set([...before.ids, id]) })),
    }
}
