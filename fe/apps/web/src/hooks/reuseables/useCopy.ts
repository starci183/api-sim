"use client"

import { useEffect, useRef, useState } from "react"

/** What the last copy did: nothing lately, done, or refused by the browser. */
export type CopyState = "idle" | "copied" | "failed"

/** The last copy and the way to make one. */
interface Copy {
    readonly state: CopyState
    readonly copy: (text: string) => Promise<boolean>
}

/** How long a copy says it was done. */
const SHOWN_MS = 2000

/** Writes a text to the clipboard and says for a moment how it went. The text is not kept. */
export const useCopy = (): Copy => {
    const [state, setState] = useState<CopyState>("idle")
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
    useEffect(() => () => clearTimeout(timer.current), [])
    return {
        state,
        copy: async (text) => {
            clearTimeout(timer.current)
            const done = await Promise.resolve()
                .then(() => navigator.clipboard.writeText(text))
                .then(
                    () => true,
                    () => false,
                )
            setState(done ? "copied" : "failed")
            if (done) timer.current = setTimeout(() => setState("idle"), SHOWN_MS)
            return done
        },
    }
}
