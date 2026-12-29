"use client"

import { useSyncExternalStore } from "react"

/** The width from which a screen is not a phone; below it the control bar and the log start folded. */
const WIDE = "(min-width: 64rem)"

const listen = (notify: () => void): (() => void) => {
    const media = window.matchMedia(WIDE)
    media.addEventListener("change", notify)
    return () => media.removeEventListener("change", notify)
}

/** Whether the window is wide enough to stand the control bar and the log open. The server draws it folded. */
export const useIsWide = (): boolean =>
    useSyncExternalStore(
        listen,
        () => window.matchMedia(WIDE).matches,
        () => false,
    )
