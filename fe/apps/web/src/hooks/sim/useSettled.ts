"use client"

import { useEffect, useState } from "react"

/** How long a typed text rests before it is asked for. */
const SETTLE_MS = 300

/** A text once it has stopped changing for a moment, so that typing a word asks the server once. */
export const useSettled = (text: string): string => {
    const [settled, setSettled] = useState(text)
    useEffect(() => {
        const timer = setTimeout(() => setSettled(text), SETTLE_MS)
        return () => clearTimeout(timer)
    }, [text])
    return settled
}
