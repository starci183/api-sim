"use client"

import { useTranslations } from "next-intl"
import { usePhoneWorld, useSimulatedNow } from "@/hooks/sim"
import { metaPageIdOf, metaThreadOf } from "@/modules/vendor-state"
import type { MetaChatApp, MetaPhoneConversation, PhoneChatMessage, PhoneReply } from "@/modules/types"
import { useArrivals } from "./useArrivals"
import { useSampleTalk } from "./useSampleTalk"
import { useChatDays } from "./useChatDays"

/** A chat with a Page on Messenger or with an account on Instagram. */
export interface MetaTalk {
    /** The simulator does not answer: the page says so, and the phone stands aside. */
    readonly isDown: boolean
    readonly messages: ReadonlyArray<PhoneChatMessage>
    readonly startedAt: string
    readonly now: string
    readonly isTyping: boolean
    /** The Page has seen the last message of the person. */
    readonly isSeen: boolean
    readonly isLastMine: boolean
    readonly replies: ReadonlyArray<PhoneReply>
    /** Sends a line and says whether it was taken. */
    readonly say: (text: string) => Promise<boolean>
    readonly tap: (title: string, payload: string) => void
    readonly sendPicture: (picture: string) => void
    readonly like: () => void
}

/** The lines of the sample: who says each. The words stand in the catalog under the same names. */
const LINES = [
    { id: "hello", side: "person" },
    { id: "answer", side: "page" },
    { id: "price", side: "page" },
    { id: "order", side: "person" },
] as const

/** A thumbs up is sent as the sign itself, which is a character in a message and no icon of this page. */
const THUMB = String.fromCodePoint(0x1f44d)

/** An invented chat: what a person writes is added to it and goes nowhere. */
const useSampleMetaTalk = (): MetaTalk => {
    const t = useTranslations("preview")
    const talk = useSampleTalk()
    const { today } = useChatDays()
    const say = (text: string): Promise<boolean> => {
        talk.say(text)
        return Promise.resolve(true)
    }
    const messages = [
        ...LINES.map((line) => ({ ...line, text: t(`messenger.lines.${line.id}`), isNew: false })),
        ...talk.said.map((text, index) => ({ id: `mine-${index}`, side: "person" as const, text, isNew: true })),
    ].map((message, index) => ({
        ...message,
        picture: null,
        day: index === 0 ? `${today} ${talk.clock("12:58")}` : null,
        isSample: false,
    }))
    return {
        isDown: false,
        messages,
        startedAt: talk.clock("12:58"),
        now: talk.clock("13:20"),
        isTyping: false,
        isSeen: false,
        isLastMine: messages.at(-1)?.side === "person",
        replies: [],
        say,
        tap: (title) => void say(title),
        sendPicture: () => undefined,
        like: () => void say(THUMB),
    }
}

/** The buttons the Page offers now: only under its own message while that is the last one. */
const repliesOf = (thread: MetaPhoneConversation | undefined): ReadonlyArray<PhoneReply> => {
    const last = thread?.messages.at(-1)
    return last?.from === "page" ? (last.quickReplies ?? []) : []
}

/** Whether the Page is writing at the simulated moment. */
const isTypingAt = (thread: MetaPhoneConversation | undefined, now: string | undefined): boolean => {
    const until = thread?.typingUntil
    return typeof until === "string" && now !== undefined && Date.parse(until) > Date.parse(now)
}

/** Whether the Page has seen the last message the person wrote. */
const isSeenBy = (thread: MetaPhoneConversation | undefined): boolean => {
    const mine = thread?.messages.findLast((message) => message.from === "customer")
    const seen = thread?.seenByPageAt
    return mine !== undefined && typeof seen === "string" && Date.parse(seen) >= Date.parse(mine.at)
}

/** The chat of the played person, or the invented one: a sample asks the server for nothing. */
export const useMetaTalk = (app: MetaChatApp, isLive: boolean): MetaTalk => {
    const sample = useSampleMetaTalk()
    const world = usePhoneWorld("meta", isLive)
    const clock = useSimulatedNow(isLive)
    const thread = metaThreadOf(world.state, app, world.personId)
    const { mark } = useChatDays()
    const arrivals = useArrivals(
        `${app}:${world.personId}:${metaPageIdOf(world.state)}`,
        world.state === undefined ? undefined : (thread?.messages.map((message) => message.id) ?? []),
    )
    if (!isLive) return sample
    const send = (body: Readonly<Record<string, unknown>>): Promise<boolean> =>
        world.run("messages", { platform: app, ...body })
    const marked = mark(thread?.messages ?? [], clock, (day, message) => `${day} ${world.timeOf(message.at)}`)
    const messages = marked.map((message) => ({
        day: message.day,
        isSample: message.isSample === true,
        id: message.id,
        side: message.from === "page" ? ("page" as const) : ("person" as const),
        text: message.text === "" ? null : message.text,
        picture: message.attachments.find((each) => each.type === "image")?.url ?? null,
        isNew: arrivals.isNew(message.id),
    }))
    const first = thread?.messages[0]?.at
    return {
        isDown: world.isDown,
        messages,
        startedAt: first === undefined ? world.now : world.timeOf(first),
        now: world.now,
        isTyping: isTypingAt(thread, clock),
        isSeen: isSeenBy(thread),
        isLastMine: messages.at(-1)?.side === "person",
        replies: repliesOf(thread),
        say: (text) => send({ text }),
        tap: (title, payload) => void send({ text: title, quickReply: payload }),
        sendPicture: (picture) => void send({ image: true, picture }),
        like: () => void send({ text: THUMB }),
    }
}
