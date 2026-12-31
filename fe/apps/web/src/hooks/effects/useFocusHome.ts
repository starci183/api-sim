"use client"

import { useEffect, useRef } from "react"

/** How long after a change the focus may still be lost: a dialog fades out first and gives it back last. */
const WATCH_MS = 1000

/** Frames in a row without focus before it counts as lost; a closing dialog gives it back within one. */
const LOST_FRAMES = 3

/** True when the element says exactly this, or a part of it does: a list's heading also holds its count. */
const says = (element: HTMLElement, name: string): boolean =>
    [element, ...element.querySelectorAll("*")].some((each) => each.textContent.trim() === name)

/** Puts the focus on the heading or the command of the page that carries this name. */
const focusNamed = (name: string): void => {
    const places = document.querySelectorAll<HTMLElement>("main h1, main h2, main h3, main button")
    const home = [...places].find((each) => each.offsetParent !== null && says(each, name))
    if (home === undefined) return
    if (!(home instanceof HTMLButtonElement)) home.tabIndex = -1
    home.focus()
}

/**
 * Keeps the reader's place when what had the focus is gone: a button the next view does not have, the row of a deleted
 * thing. After each change of `watched` it looks for a moment whether the focus fell to the page, and only then puts it on
 * the heading or the button named `home`. The first draw takes no focus; while `watched` is still being read it is
 * `undefined`, and what is read first counts as that first draw.
 */
export const useFocusHome = (watched: string | undefined, home: string): void => {
    const seen = useRef(watched)
    useEffect(() => {
        const before = seen.current
        if (watched === undefined || before === watched) return undefined
        seen.current = watched
        if (before === undefined) return undefined
        const end = performance.now() + WATCH_MS
        let lost = 0
        let frame = 0
        const look = (now: number): void => {
            lost = document.activeElement === document.body ? lost + 1 : 0
            if (lost === LOST_FRAMES) focusNamed(home)
            else if (now < end) frame = requestAnimationFrame(look)
        }
        frame = requestAnimationFrame(look)
        return () => cancelAnimationFrame(frame)
    }, [watched, home])
}
