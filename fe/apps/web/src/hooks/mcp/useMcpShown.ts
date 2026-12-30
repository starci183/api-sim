"use client"

import { useState } from "react"
import { useCopy, type CopyState } from "@/hooks/reuseables"
import type { CreatedMcpKey } from "@/modules/types"

/** The key just made. Its text is held in the memory of this screen only, until the reader is done with it. */
export interface McpShownKey {
    readonly name: string
    readonly key: string
    /** True once the browser took the setup text: the text is then put away. */
    readonly isSetupCopied: boolean
    readonly isKeyCopied: boolean
    /** True while the reader is asked whether to close without having copied. */
    readonly isLeaving: boolean
}

/** The once-only key and what the reader has done with it. */
export interface McpShown {
    readonly reveal: McpShownKey | null
    /** True when the browser refused the last copy. */
    readonly hasCopyFailed: boolean
    readonly setupCopy: CopyState
    readonly keyCopy: CopyState
    readonly show: (made: CreatedMcpKey) => void
    /** Copies a setup text, with or without the key in it. */
    readonly copySetup: (text: string) => Promise<void>
    readonly copyKey: () => Promise<void>
    /** Notes that a field copied part of the setup by its own action. */
    readonly noteCopied: () => void
    readonly close: () => void
    readonly keepOpen: () => void
    /** Forgets the key. */
    readonly forget: () => void
}

/** Holds a new key while it is on screen and lets go of it. */
export const useMcpShown = (): McpShown => {
    const setup = useCopy()
    const secret = useCopy()
    const [reveal, setReveal] = useState<McpShownKey | null>(null)
    const note = (change: Partial<McpShownKey>): void =>
        setReveal((now) => (now === null ? null : { ...now, ...change }))
    const forget = (): void => setReveal(null)
    return {
        reveal,
        hasCopyFailed: setup.state === "failed" || secret.state === "failed",
        setupCopy: setup.state,
        keyCopy: secret.state,
        show: (made) =>
            setReveal({
                name: made.name,
                key: made.key,
                isSetupCopied: false,
                isKeyCopied: false,
                isLeaving: false,
            }),
        copySetup: async (text) => {
            if (await setup.copy(text)) note({ isSetupCopied: true })
        },
        copyKey: async () => {
            if (reveal !== null && (await secret.copy(reveal.key))) note({ isKeyCopied: true })
        },
        noteCopied: () => note({ isKeyCopied: true }),
        close: () => {
            if (reveal === null) return
            if (reveal.isSetupCopied || reveal.isKeyCopied) forget()
            else note({ isLeaving: true })
        },
        keepOpen: () => note({ isLeaving: false }),
        forget,
    }
}
