"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { usePhoneWorld, useVendorAccount } from "@/hooks/sim"
import { zaloChatOf, type ZaloStateMessage } from "@/modules/vendor-state"
import { useSampleTalk } from "./useSampleTalk"

/** One message of the chat, on the side of who wrote it. */
export interface ZaloTalkMessage {
    readonly id: string
    readonly side: "account" | "person"
    readonly text: string
    readonly time: string
}

/** A chat with an Official Account. */
export interface ZaloTalk {
    /** The simulator does not answer: the page says so, and the phone stands aside. */
    readonly isDown: boolean
    readonly person: string
    readonly isFollowing: boolean
    readonly messages: ReadonlyArray<ZaloTalkMessage>
    readonly now: string
    readonly follow: () => void
    /** Sends a line and says whether it was taken. */
    readonly say: (text: string) => Promise<boolean>
}

/** The lines of the sample: who says each and when. The words stand in the catalog under the same names. */
const LINES = [
    { id: "received", side: "account", time: "12:30" },
    { id: "ask", side: "person", time: "12:42" },
    { id: "again", side: "account", time: "12:42" },
    { id: "greeting", side: "account", time: "12:43" },
    { id: "offer", side: "account", time: "13:13" },
] as const

/** An invented chat: what a person writes is added to it and goes nowhere. */
const useSampleZaloTalk = (): ZaloTalk => {
    const t = useTranslations("preview")
    const [isFollowing, setIsFollowing] = useState(false)
    const talk = useSampleTalk()
    // the greeting names the shop the phone is headed by
    const shop = useVendorAccount("zalo").name
    const now = talk.clock("13:20")
    return {
        isDown: false,
        person: t("person"),
        isFollowing,
        messages: [
            ...LINES.map((line) => ({
                ...line,
                text: t(`zalo.lines.${line.id}`, { shop }),
                time: talk.clock(line.time),
            })),
            ...talk.said.map((text, index) => ({ id: `mine-${index}`, side: "person" as const, text, time: now })),
        ],
        now,
        follow: () => setIsFollowing(true),
        say: (text) => {
            talk.say(text)
            return Promise.resolve(true)
        },
    }
}

/** The chat of the played person with the Official Account, or the invented one: a sample asks the server for nothing. */
export const useZaloTalk = (isLive: boolean): ZaloTalk => {
    const t = useTranslations("phones.zalo.kinds")
    const sample = useSampleZaloTalk()
    const world = usePhoneWorld("zalo", isLive)
    if (!isLive) return sample
    const chat = zaloChatOf(world.state, world.personId)
    const wordsOf = ({ kind, text }: ZaloStateMessage): string => text ?? (kind === "text" ? "" : t(kind))
    return {
        isDown: world.isDown,
        person: world.person,
        isFollowing: chat.isFollowing,
        messages: chat.messages.map((message) => ({
            id: message.id,
            side: message.from === "oa" ? "account" : "person",
            text: wordsOf(message),
            time: world.timeOf(message.at),
        })),
        now: world.now,
        follow: () => void world.run("follow", {}),
        say: (text) => world.run("messages", { text }),
    }
}
