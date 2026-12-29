"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { MetaChatApp, MetaPhoneConversation, PhoneChatMessage, PhoneReply } from "@/modules/types"
import { firstLetter, isSeen, isTypingAt, messagesOf, repliesOf, shopPictureSrc } from "./phone.shared"
import { useMetaPhone } from "./useMetaPhone"
import { useSampleTalk } from "./useSampleTalk"

/** The talk of one person with one Page, as the phones of Messenger and Instagram draw it. */
export interface MetaChatRead {
    /** The name, the picture and the words about the Page or the account. */
    readonly name: string
    readonly logo: string | null
    readonly initial: string
    readonly category: string
    readonly greeting: string
    readonly handle: string
    readonly followers: number
    readonly posts: number
    readonly isVerified: boolean
    readonly messages: ReadonlyArray<PhoneChatMessage>
    readonly startedAt: string
    readonly clock: string
    readonly isTyping: boolean
    readonly isSeen: boolean
    readonly isLastMine: boolean
    readonly replies: ReadonlyArray<PhoneReply>
    /** The webhook of a message of the person that could not be delivered, or null. */
    readonly failedDelivery: string | null
    readonly draft: string
    readonly write: (draft: string) => void
    readonly submit: () => void
    readonly tap: (title: string, payload: string) => void
    readonly sendPicture: (picture: string) => void
    readonly like: () => void
    readonly replay: (id: string) => void
    readonly isPending: boolean
}

/** The invented talk a guest sees. */
const LINES = [
    { id: "hello", side: "person" },
    { id: "answer", side: "page" },
    { id: "price", side: "page" },
    { id: "order", side: "person" },
] as const

/** A thumbs up is sent as the sign itself, which is a character in a message and no icon of this page. */
const THUMB = String.fromCodePoint(0x1f44d)

/** The talk in one of Meta's chat apps: the state of the shop for a reader with a session, the sample for a guest. */
export const useMetaChat = (platform: MetaChatApp, shopId?: string): MetaChatRead => {
    const sample = useTranslations("preview")
    const format = useFormatter()
    const talk = useSampleTalk()
    const phone = useMetaPhone(shopId)
    const page = phone.shop?.accounts.facebook
    const profileId = phone.profile?.id
    const thread: MetaPhoneConversation | undefined = phone.state?.conversations.find(
        (each) => each.platform === platform && each.profileId === profileId,
    )
    const time = (at: string): string => format.dateTime(new Date(at), { hour: "2-digit", minute: "2-digit" })
    const name = page?.name ?? sample("shop")
    const guest = LINES.map((line) => ({
        id: line.id,
        side: line.side,
        text: sample(`messenger.lines.${line.id}`),
        picture: null,
    }))
    const said = talk.said.map((text, index) => ({
        id: `mine-${index}`,
        side: "person" as const,
        text,
        picture: null,
    }))
    const messages = phone.isLive ? messagesOf(thread) : [...guest, ...said]
    const send = (body: Readonly<Record<string, unknown>>): void => {
        if (profileId === undefined) return
        void phone.act("messages", { profileId, platform, ...body })
    }
    const say = (text: string): void => (phone.isLive ? send({ text }) : talk.say(text))
    const failed = thread?.messages.findLast((message) => message.from === "customer")?.deliveryId ?? null
    const isFailed = phone.deliveries?.some((each) => each.id === failed && each.state === "failed") === true
    const first = thread?.messages[0]?.at
    return {
        name,
        logo: shopPictureSrc(page?.logo ?? null),
        initial: page === undefined ? sample("initials") : firstLetter(name),
        category: page?.kind ?? sample("messenger.category"),
        greeting: page?.greeting ?? "",
        handle: page?.handle ?? sample("handle"),
        followers: page?.followers ?? 0,
        posts: phone.state?.posts.filter((post) => post.platform === "instagram").length ?? 0,
        isVerified: page?.verified ?? false,
        messages,
        startedAt: first === undefined ? talk.clock("12:58") : time(first),
        clock: phone.now === undefined ? talk.clock("13:20") : time(phone.now),
        isTyping: isTypingAt(thread, phone.now),
        isSeen: isSeen(thread),
        isLastMine: messages.at(-1)?.side === "person",
        replies: repliesOf(thread),
        failedDelivery: isFailed ? failed : null,
        draft: talk.draft,
        write: talk.write,
        submit: () => {
            const text = talk.draft.trim()
            if (text === "") return
            say(text)
            talk.write("")
        },
        tap: (title, payload) => send({ text: title, quickReply: payload }),
        sendPicture: (picture) => send({ image: true, picture }),
        like: () => say(THUMB),
        replay: phone.replay,
        isPending: phone.isPending,
    }
}
