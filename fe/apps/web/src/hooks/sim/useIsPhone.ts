"use client"

import { useSyncExternalStore } from "react"

/** Below this width a table of the Grammar draws each row as a list item. */
const PHONE = "(max-width: 47.9375rem)"

const listen = (notify: () => void): (() => void) => {
    const media = window.matchMedia(PHONE)
    media.addEventListener("change", notify)
    return () => media.removeEventListener("change", notify)
}

/** True on a phone, where a row is a list item and a column's name is not drawn. The server draws the wide table. */
export const useIsPhone = (): boolean =>
    useSyncExternalStore(
        listen,
        () => window.matchMedia(PHONE).matches,
        () => false,
    )
