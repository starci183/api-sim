"use client"

import { useCallback, useEffect, useState } from "react"

/** How long a closing drawer may still take the focus back to its button. */
const HOLD_MS = 800

/** The screen the phone shows; a form or a dialog over it is entered at its first control. */
const SCREEN = ".site-desk-motion"

const enter = (screen: HTMLElement): void => {
    const first = screen.querySelector<HTMLElement>("input, select, textarea, button")
    if (screen.dataset.over === "true" && first !== null) return first.focus()
    screen.tabIndex = -1
    screen.focus({ preventScroll: true })
}

/** Gives a way to put the focus into what the phone just opened, and to keep it there while a drawer fades out. */
export const useFocusScreen = (): (() => void) => {
    const [asked, setAsked] = useState(0)
    useEffect(() => {
        if (asked === 0) return undefined
        const end = performance.now() + HOLD_MS
        let frame = 0
        const hold = (now: number): void => {
            const screen = document.querySelector<HTMLElement>(SCREEN)
            if (screen !== null && !screen.contains(document.activeElement)) enter(screen)
            if (now < end) frame = requestAnimationFrame(hold)
        }
        frame = requestAnimationFrame(hold)
        return () => cancelAnimationFrame(frame)
    }, [asked])
    return useCallback(() => setAsked((was) => was + 1), [])
}
