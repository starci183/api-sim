"use client"

import { useFormatter } from "next-intl"
import { useState } from "react"

/** What a person does on a sample phone: the lines they sent, the one being written, and the clock of the day it happens on. */
export interface SampleTalk {
    readonly said: ReadonlyArray<string>
    readonly draft: string
    readonly write: (draft: string) => void
    /** Adds a line to the talk; it goes nowhere else. */
    readonly say: (text: string) => void
    /** Says what stands in the field and empties it; a blank field says nothing. */
    readonly submit: () => void
    /** Writes a time of the invented day, in the time of the shop, as the reader's language writes it. */
    readonly clock: (time: string) => string
}

/** Holds what a person writes on a phone with invented talk in it. */
export const useSampleTalk = (): SampleTalk => {
    const format = useFormatter()
    const [draft, setDraft] = useState("")
    const [said, setSaid] = useState<ReadonlyArray<string>>([])
    const say = (text: string): void => setSaid((lines) => [...lines, text])
    return {
        said,
        draft,
        write: setDraft,
        say,
        submit: () => {
            const text = draft.trim()
            if (text === "") return
            say(text)
            setDraft("")
        },
        clock: (time) =>
            format.dateTime(new Date(`2026-12-29T${time}:00+07:00`), { hour: "2-digit", minute: "2-digit" }),
    }
}
