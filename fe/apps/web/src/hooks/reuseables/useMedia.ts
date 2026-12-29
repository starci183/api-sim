"use client"

import { useCallback, useSyncExternalStore } from "react"

/** True while the window matches the media query. The server, which has no window, draws the page of a wide one. */
export const useMedia = (query: string): boolean => {
    const listen = useCallback(
        (notify: () => void): (() => void) => {
            const media = window.matchMedia(query)
            media.addEventListener("change", notify)
            return () => media.removeEventListener("change", notify)
        },
        [query],
    )
    return useSyncExternalStore(
        listen,
        () => window.matchMedia(query).matches,
        () => false,
    )
}
