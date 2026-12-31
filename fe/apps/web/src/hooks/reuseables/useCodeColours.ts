"use client"

import { useSyncExternalStore } from "react"
import { highlighterStore } from "@/modules/code"
import type { CodeColours, CodeText } from "@/modules/types"

const PLAIN: CodeColours = {}

const notYet = (): undefined => undefined

/** The colours of the texts on show; none while the highlighter is on its way, and the plain text stands until then. */
export const useCodeColours = (texts: ReadonlyArray<CodeText>): CodeColours => {
    const colour = useSyncExternalStore(highlighterStore.subscribe, highlighterStore.read, notYet)
    return colour === undefined ? PLAIN : colour(texts)
}
