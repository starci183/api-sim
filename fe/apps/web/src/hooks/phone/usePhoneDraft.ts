"use client"

import { useState } from "react"

/** The line being written on a phone. */
export interface PhoneDraft {
    readonly draft: string
    readonly write: (draft: string) => void
    /** Sends what stands in the field and empties it once it was taken; a blank field sends nothing. */
    readonly submit: () => void
}

/** Holds the line being written on a phone; `send` says whether it was taken, and a line that was not stays in the field. */
export const usePhoneDraft = (send: (text: string) => Promise<boolean>): PhoneDraft => {
    const [draft, setDraft] = useState("")
    const submit = async (): Promise<void> => {
        const text = draft.trim()
        if (text === "") return
        const isTaken = await send(text)
        // what was typed meanwhile is the next line
        if (isTaken) setDraft((now) => (now.trim() === text ? "" : now))
    }
    return { draft, write: setDraft, submit: () => void submit() }
}
