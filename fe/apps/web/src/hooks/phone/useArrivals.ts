"use client"

import { useState } from "react"

/** Which things came while the screen was open: what stood at the first read is never new, so nothing moves on load. */
export interface Arrivals {
    readonly isNew: (id: string) => boolean
    /** The thing has moved in; it does not move again. */
    readonly settle: (id: string) => void
}

/** Watches the keys of a list; `ids` is undefined until the list is first read. */
export const useArrivals = (ids: ReadonlyArray<string> | undefined): Arrivals => {
    const [seen, setSeen] = useState<ReadonlySet<string>>()
    if (seen === undefined && ids !== undefined) setSeen(new Set(ids))
    return {
        isNew: (id) => seen !== undefined && !seen.has(id),
        settle: (id) => setSeen((before) => new Set([...(before ?? []), id])),
    }
}
