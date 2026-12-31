"use client"

import { useFormatter, useTranslations } from "next-intl"

/** Which day a message begins: the line that stands over it, or null while the day stays the same. */
export interface DayMarked {
    readonly day: string | null
}

/** What tells a message's day. */
export interface DatedMessage {
    readonly at: string
}

/** The days of a chat: "today", "yesterday", else the day and the month. */
export interface ChatDays {
    /** What a chat of one day says over its first message. */
    readonly today: string
    /**
     * Marks each message that is the first of its day, seen from the instant `now`. `lineOf` writes the line where an app
     * puts more than the day on it.
     */
    readonly mark: <Message extends DatedMessage>(
        messages: ReadonlyArray<Message>,
        now: string | undefined,
        lineOf?: (day: string, message: Message) => string,
    ) => ReadonlyArray<Message & DayMarked>
}

const DAY_MS = 86_400_000

/** Says the day of each message of a chat, in the time zone of the shop. */
export const useChatDays = (): ChatDays => {
    const t = useTranslations("phones.day")
    const format = useFormatter()
    const calendar = (instant: number): string =>
        format.dateTime(new Date(instant), { year: "numeric", month: "2-digit", day: "2-digit" })
    const dayOf = (instant: number, now: number): string => {
        const written = calendar(instant)
        if (written === calendar(now)) return t("today")
        if (written === calendar(now - DAY_MS)) return t("yesterday")
        return format.dateTime(new Date(instant), { day: "2-digit", month: "2-digit" })
    }
    return {
        today: t("today"),
        mark: (messages, now, lineOf) => {
            // until the simulator's clock is read there is nothing to tell the days from
            if (now === undefined) return messages.map((message) => ({ ...message, day: null }))
            const days = messages.map((message) => dayOf(Date.parse(message.at), Date.parse(now)))
            return messages.map((message, index) => {
                const day = days[index] ?? ""
                if (day === days[index - 1]) return { ...message, day: null }
                return { ...message, day: lineOf === undefined ? day : lineOf(day, message) }
            })
        },
    }
}
