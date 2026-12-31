"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"

/** How long the phone takes to grow or to go back. */
const GROW_MS = 250
/** How long the page under the phone takes to measure its panes again, a few frames; the phone rests on them meanwhile. */
const SETTLE_MS = 80
const GROW_EASE = "cubic-bezier(0.2, 0, 0, 1)"

/** What the style sheet reads: the stage fills the window. */
const ZOOMED = "data-zoomed"

/** Where the button stands that brings the phone back. */
const TOOLS = ".site-stage__tools"

/** Whether the phone stands over the whole window, and the one act of the button at it. */
export interface PhoneZoomRead {
    readonly isZoomed: boolean
    readonly toggle: () => void
}

/** The parts of a stage the movement needs, and what it covers, kept from the moment it opens: the page may leave before it closes. */
interface StageParts {
    readonly stage: HTMLElement
    readonly place: HTMLElement
    readonly covered: ReadonlyArray<HTMLElement>
}

/** The page round the stage: what stands beside it and beside each part that holds it. Toasts and tooltips hang on the body and stay. */
const coveredBy = (part: Element): ReadonlyArray<HTMLElement> => {
    const holder = part.parentElement
    if (holder === null || holder === document.body) return []
    const beside = [...holder.children].filter((each) => each !== part)
    const seen = beside.filter((each) => each instanceof HTMLElement).filter((each) => !each.hidden)
    return [...seen, ...coveredBy(holder)]
}

/** The stage of the page's one phone; undefined while its phone stands aside. */
const findStage = (): StageParts | undefined => {
    const stage = document.querySelector<HTMLElement>(".site-stage[data-fit='pane'], .site-stage[data-fit='screen']")
    const place = stage?.querySelector<HTMLElement>(".site-stage__place")
    return stage === null || place === null || place === undefined
        ? undefined
        : { stage, place, covered: coveredBy(stage) }
}

/** Hides the page the phone stands over, from the eye, the keyboard and a screen reader alike. */
const setCovered = ({ covered }: StageParts, isCovered: boolean): void => {
    for (const part of covered) part.hidden = isCovered
}

/** The transform that makes a box of size `from` look as it stands at `to`. */
const placedAt = (from: DOMRect, to: DOMRect): string =>
    `translate(${String(to.x - from.x)}px, ${String(to.y - from.y)}px) scale(${String(to.width / from.width)})`

const isStill = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches

const cover = (parts: StageParts): void => {
    parts.stage.setAttribute(ZOOMED, "")
    setCovered(parts, true)
}

/** Opens the phone over the window and lets it grow from where it stood. */
const grow = (parts: StageParts, before: DOMRect): void => {
    const { place } = parts
    cover(parts)
    if (isStill()) return
    const from = placedAt(place.getBoundingClientRect(), before)
    place.animate([{ transform: from }, { transform: "none" }], { duration: GROW_MS, easing: GROW_EASE })
}

const uncover = (parts: StageParts): void => {
    parts.stage.removeAttribute(ZOOMED)
    setCovered(parts, false)
}

/** Lets the phone go back to where it stood in its pane, and only then shows the page again. The answer ends it at once. */
const shrink = (parts: StageParts, before: DOMRect, done: () => void): (() => void) => {
    const { place } = parts
    const duration = isStill() ? 0 : GROW_MS
    const frames = [{ transform: "none" }, { transform: placedAt(place.getBoundingClientRect(), before) }]
    const movement = place.animate(frames, { duration, easing: GROW_EASE, fill: "forwards" })
    const end = (): void => {
        clearTimeout(back)
        clearTimeout(rest)
        uncover(parts)
        movement.cancel()
        done()
    }
    const back = setTimeout(() => setCovered(parts, false), duration)
    const rest = setTimeout(end, duration + SETTLE_MS)
    return end
}

/**
 * The phone over the whole window. It is the same phone with the same talk: only the stage it stands on is laid over the page, so
 * what is typed, scrolled to and focused stays. Escape goes back. It also goes back when the simulator stops answering.
 */
export const usePhoneZoom = (isDown: boolean): PhoneZoomRead => {
    const isZoomed = usePreviewPaneStore((state) => state.pane === "zoom")
    const open = usePreviewPaneStore((state) => state.open)
    const close = usePreviewPaneStore((state) => state.close)
    /** Where the phone stood when it was asked for: the page is drawn anew before the movement can look. */
    const stood = useRef<DOMRect | null>(null)
    /** Ends a phone that is still on its way. */
    const settle = useRef<() => void>(() => undefined)

    useLayoutEffect(
        () =>
            usePreviewPaneStore.subscribe((next, last) => {
                if (next.pane !== "zoom" || last.pane === "zoom") return
                settle.current()
                stood.current = findStage()?.place.getBoundingClientRect() ?? null
            }),
        [],
    )

    useLayoutEffect(() => {
        const parts = findStage()
        const before = stood.current
        if (!isZoomed || parts === undefined || before === null) return undefined
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
        const opener = active === null || parts.stage.contains(active) ? null : active
        grow(parts, before)
        if (opener !== null) parts.stage.querySelector<HTMLElement>(`${TOOLS} button`)?.focus()
        return () => {
            settle.current = shrink(parts, before, () => {
                settle.current = () => undefined
                if (document.activeElement?.closest(TOOLS) instanceof HTMLElement) opener?.focus()
            })
        }
    }, [isZoomed])

    useEffect(() => close, [close])

    useEffect(() => {
        if (!isZoomed) return undefined
        const leave = (event: KeyboardEvent): void => {
            if (event.key === "Escape" && !event.defaultPrevented) close()
        }
        window.addEventListener("keydown", leave)
        return () => window.removeEventListener("keydown", leave)
    }, [isZoomed, close])

    useEffect(() => {
        if (isDown && isZoomed) close()
    }, [isDown, isZoomed, close])

    return { isZoomed, toggle: () => (isZoomed ? close() : open("zoom")) }
}
