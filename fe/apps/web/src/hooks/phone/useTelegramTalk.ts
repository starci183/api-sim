"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useState } from "react"
import { usePhoneWorld, useShops, useSimulatedNow, useVendorAccount } from "@/hooks/sim"
import type { SimulationActionBody, TelegramBubbleView, TelegramQuote, TelegramTalk } from "@/modules/types"
import {
    telegramBoardOf,
    telegramDoingAt,
    telegramKeysOf,
    telegramPieces,
    telegramStageOf,
    telegramTalkOf,
    type TelegramStateMessage,
    type TelegramStatePress,
    type TelegramStateTalk,
} from "@/modules/vendor-state"
import { type DayMarked, useChatDays } from "./useChatDays"
import { useArrivals } from "./useArrivals"
import { useSampleTelegramTalk } from "./useSampleTelegramTalk"

const KILOBYTE = 1024

/** How the messages of a chat are drawn, and one of them where another answers it. */
interface TelegramBubbles {
    readonly bubbleOf: (message: TelegramStateMessage & DayMarked) => TelegramBubbleView
    /** One line of a message by its id; null when it is none or gone. */
    readonly quoteOf: (id: string | null) => TelegramQuote | null
}

/** Turns the messages of a chat into what the phone draws. */
const useBubbles = (
    { chat, presses }: TelegramStateTalk,
    timeOf: (at: string) => string,
    isNew: (id: string) => boolean,
): TelegramBubbles => {
    const t = useTranslations("phones.telegram")
    const format = useFormatter()
    const bot = useVendorAccount("telegram").name
    const waiting = presses.filter((press) => press.answeredAt === null && isNew(press.id))
    const quoteOf = (id: string | null): TelegramQuote | null => {
        const answered = chat?.messages.find((message) => message.id === id)
        if (answered === undefined) return null
        const { profileId, text, photo } = answered
        return { name: profileId === null ? bot : t("you"), text: text || t(photo === null ? "file" : "photo") }
    }
    const bubbleOf = (message: TelegramStateMessage & DayMarked): TelegramBubbleView => ({
        day: message.day,
        isSample: message.isSample === true,
        id: message.id,
        side: message.profileId === null ? "account" : "person",
        pieces: telegramPieces(message.text, message.entities),
        picture: message.photo,
        file:
            message.document === null
                ? null
                : {
                      url: message.document.url,
                      name: message.document.name,
                      size: format.number(Math.ceil(message.document.size / KILOBYTE), {
                          style: "unit",
                          unit: "kilobyte",
                      }),
                  },
        quote: quoteOf(message.replyToId),
        rows: telegramKeysOf(message, waiting),
        time: timeOf(message.at),
        isEdited: message.editedAt !== null,
        isTaken: message.isSeen,
        isNew: isNew(message.id),
    })
    return { bubbleOf, quoteOf }
}

/** The answer to the last press made while the phone is open, until the reader closed it. */
const useNotice = (
    presses: ReadonlyArray<TelegramStatePress>,
    isNew: (id: string) => boolean,
): Pick<TelegramTalk, "notice" | "closeNotice"> => {
    const [closedId, setClosedId] = useState("")
    const last = presses.findLast(({ answeredAt }) => answeredAt !== null)
    const isShown = last !== undefined && last.text !== "" && last.id !== closedId && isNew(last.id)
    return {
        notice: isShown ? { id: last.id, text: last.text, isAlert: last.isAlert } : null,
        closeNotice: () => setClosedId(last?.id ?? ""),
    }
}

/** The chat of the played person with the bot of the shop, or the invented one: a sample asks the server for nothing. */
export const useTelegramTalk = (isLive: boolean): TelegramTalk => {
    const sample = useSampleTelegramTalk()
    const world = usePhoneWorld("telegram", isLive)
    const clock = useSimulatedNow(isLive)
    const shopId = useShops().shop?.id ?? ""
    const state = telegramTalkOf(world.state, world.personId)
    const { chat, presses } = state
    const ids = [...(chat?.messages ?? []), ...presses].map(({ id }) => id)
    const { isNew } = useArrivals(`${shopId}:${world.personId}`, world.state === undefined ? undefined : ids)
    const { bubbleOf, quoteOf } = useBubbles(state, world.timeOf, isNew)
    const notice = useNotice(presses, isNew)
    const { mark } = useChatDays()
    if (!isLive) return sample
    const wanted = chat?.forceReply ?? null
    const send = (body: SimulationActionBody): Promise<boolean> =>
        world.run("messages", wanted === null ? body : { ...body, replyToId: wanted.messageId })
    return {
        isDown: world.isDown,
        stage: telegramStageOf(chat),
        messages: mark(chat?.messages ?? [], clock).map((message) => bubbleOf(message)),
        now: world.now,
        doing: telegramDoingAt(chat, clock),
        board: telegramBoardOf(chat),
        reply: quoteOf(wanted?.messageId ?? null),
        hint: [wanted?.placeholder, chat?.keyboard?.placeholder].find(Boolean) ?? "",
        ...notice,
        isPressable: true,
        say: (text) => send({ text }),
        begin: () => void world.run("start", {}),
        press: (buttonId) => void world.run("press", { buttonId }),
        sendPicture: (picture) => void send({ text: "", image: true, picture }),
    }
}
