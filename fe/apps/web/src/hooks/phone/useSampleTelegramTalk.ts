"use client"

import { useTranslations } from "next-intl"
import { useVendorAccount } from "@/hooks/sim"
import type { TelegramTalk } from "@/modules/types"
import { telegramPieces } from "@/modules/vendor-state"
import { useChatDays } from "./useChatDays"
import { useSampleTalk } from "./useSampleTalk"

/** The lines of the sample: who says each and when. The words stand in the catalog under the same names. */
const LINES = [
    { id: "hello", side: "account", time: "13:16" },
    { id: "ask", side: "person", time: "13:18" },
    { id: "offer", side: "account", time: "13:19" },
] as const

/** The buttons under the last line of the sample. */
const SAMPLE_KEYS = ["take", "later"] as const

/** An invented chat: what a person writes is added to it and goes nowhere. */
export const useSampleTelegramTalk = (): TelegramTalk => {
    const t = useTranslations("preview.telegram")
    const talk = useSampleTalk()
    const shop = useVendorAccount("telegram").name
    const now = talk.clock("13:20")
    const { today } = useChatDays()
    const plain = {
        picture: null,
        file: null,
        quote: null,
        rows: [],
        isEdited: false,
        isTaken: true,
        isNew: false,
        day: null,
        isSample: false,
    }
    const keys = SAMPLE_KEYS.map((id) => ({
        id,
        text: t(`keys.${id}`),
        kind: "callback" as const,
        value: id,
        href: null,
        style: null,
        isWaiting: false,
    }))
    return {
        isDown: false,
        stage: "open",
        messages: [
            ...LINES.map((line, index) => ({
                ...plain,
                ...line,
                day: index === 0 ? today : null,
                pieces: telegramPieces(t(`lines.${line.id}`, { shop }), []),
                rows: line.id === "offer" ? [keys] : [],
                time: talk.clock(line.time),
            })),
            ...talk.said.map((text, index) => ({
                ...plain,
                id: `mine-${index}`,
                side: "person" as const,
                pieces: telegramPieces(text, []),
                time: now,
                isNew: true,
            })),
        ],
        now,
        doing: null,
        board: null,
        reply: null,
        hint: "",
        notice: null,
        isPressable: false,
        say: (text) => {
            talk.say(text)
            return Promise.resolve(true)
        },
        begin: () => undefined,
        press: () => undefined,
        sendPicture: () => undefined,
        closeNotice: () => undefined,
    }
}
