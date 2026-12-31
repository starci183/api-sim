"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { usePhoneWorld, useSimulatedNow, useVendorAccount } from "@/hooks/sim"
import type { SimulationActionBody, ZaloTalkButton, ZaloTalkMessage } from "@/modules/types"
import { zaloChatOf } from "@/modules/vendor-state"
import { useArrivals } from "./useArrivals"
import { type PictureSize, usePictureSizes } from "./usePictureSizes"
import { useSampleTalk } from "./useSampleTalk"
import { useZaloSeen } from "./useZaloSeen"
import { useChatDays } from "./useChatDays"

/** The stickers api-sim has; each is served at the address of the vendor. */
const STICKERS = ["smile", "thanks", "ok"] as const

/** A sticker a person can send. */
interface ZaloSticker {
    readonly name: (typeof STICKERS)[number]
    readonly id: string
    readonly picture: string
}

/** A chat with an Official Account. */
export interface ZaloTalk {
    /** The simulator does not answer: the page says so, and the phone stands aside. */
    readonly isDown: boolean
    readonly person: string
    /** Their phone number; an empty string in the sample. */
    readonly phone: string
    readonly isFollowing: boolean
    readonly messages: ReadonlyArray<ZaloTalkMessage>
    readonly now: string
    readonly follow: () => void
    /** Sends a line and says whether it was taken. */
    readonly say: (text: string) => Promise<boolean>
    readonly stickers: ReadonlyArray<ZaloSticker>
    /** Sends anything but a line; undefined in the sample, whose buttons then take no press. */
    readonly send: ((body: SimulationActionBody) => void) | undefined
    /** Presses a button that asks the account something. */
    readonly press: ((buttonId: string) => void) | undefined
    /** Hands over the person's details and says whether they were taken. */
    readonly share: ((body: SimulationActionBody) => Promise<boolean>) | undefined
}

/** A message that carries words alone. */
const PLAIN = {
    kind: "text",
    url: null,
    fileName: null,
    width: 0,
    height: 0,
    title: null,
    buttons: [],
    isAnswered: false,
    isWide: false,
} as const

/** The lines of the sample: who says each and when. The words stand in the catalog under the same names. */
const LINES = [
    { id: "received", side: "account", time: "12:30" },
    { id: "ask", side: "person", time: "12:42" },
    { id: "again", side: "account", time: "12:42" },
    { id: "greeting", side: "account", time: "12:43" },
    { id: "offer", side: "account", time: "13:13" },
] as const

/** What the account sends that reaches from side to side. */
const WIDE_KINDS: ReadonlySet<string> = new Set(["image", "template", "request"])

/** A picture keeps its shape: the account's fills the width, a person's stands higher than wide or wider than high. */
const boxOf = (isAccount: boolean, { width, height }: PictureSize): PictureSize => {
    const portrait = { width: 189, height: Math.min(375, Math.round((189 * height) / width)) }
    if (!isAccount && height > width) return portrait
    const wide = isAccount ? 369 : 250
    return { width: wide, height: Math.min(460, Math.round((wide * height) / width)) }
}

const buttonOf = (button: Readonly<Record<"id" | "title" | "type" | "data", string>>): ZaloTalkButton => {
    const { id, title, type, data } = button
    if (type.startsWith("oa.query.")) return { id, title, kind: "ask", href: null }
    const isLink = type === "oa.open.url" && /^https?:\/\//.test(data)
    return isLink ? { id, title, kind: "link", href: data } : { id, title, kind: "phone", href: null }
}

/** An invented chat: what a person writes is added to it and goes nowhere. */
const useSampleZaloTalk = (): ZaloTalk => {
    const t = useTranslations("preview")
    const [isFollowing, setIsFollowing] = useState(false)
    const talk = useSampleTalk()
    // the greeting names the shop the phone is headed by
    const shop = useVendorAccount("zalo").name
    const now = talk.clock("13:20")
    const { today } = useChatDays()
    return {
        isDown: false,
        person: t("person"),
        phone: "",
        isFollowing,
        messages: [
            ...LINES.map((line, index) => ({
                ...PLAIN,
                day: index === 0 ? today : null,
                isSample: false,
                ...line,
                text: t(`zalo.lines.${line.id}`, { shop }),
                time: talk.clock(line.time),
                isNew: false,
            })),
            ...talk.said.map((text, index) => ({
                ...PLAIN,
                id: `mine-${index}`,
                side: "person" as const,
                text,
                day: null,
                isSample: false,
                time: now,
                isNew: true,
            })),
        ],
        now,
        follow: () => setIsFollowing(true),
        say: (text) => {
            talk.say(text)
            return Promise.resolve(true)
        },
        stickers: [],
        send: undefined,
        press: undefined,
        share: undefined,
    }
}

/** The chat of the played person with the Official Account, or the invented one: a sample asks the server for nothing. */
export const useZaloTalk = (isLive: boolean): ZaloTalk => {
    const sample = useSampleZaloTalk()
    const world = usePhoneWorld("zalo", isLive)
    const chat = zaloChatOf(world.state, world.personId)
    const clock = useSimulatedNow(isLive)
    const { mark } = useChatDays()
    const arrivals = useArrivals(
        `${world.shop}:${world.personId}`,
        world.state === undefined || world.personId === "" ? undefined : chat.messages.map((message) => message.id),
    )
    const sizeOf = usePictureSizes(
        isLive ? chat.messages.flatMap(({ kind, url }) => (kind === "image" && url !== null ? [url] : [])) : [],
    )
    useZaloSeen(
        isLive ? chat.messages.filter((message) => !message.isSeen).map((message) => message.id) : [],
        () => void world.run("read", {}),
    )
    if (!isLive) return sample
    return {
        isDown: world.isDown,
        person: world.person,
        phone: world.phone,
        isFollowing: chat.isFollowing,
        messages: mark(chat.messages, clock).map((message) => ({
            day: message.day,
            isSample: message.isSample,
            id: message.id,
            side: message.from === "oa" ? "account" : "person",
            kind: message.kind,
            text: message.text,
            url: message.url,
            fileName: message.fileName,
            ...boxOf(message.from === "oa", sizeOf(message.url)),
            title: message.title,
            buttons: message.buttons.map((button) => buttonOf(button)),
            isAnswered: message.isAnswered,
            isWide: message.from === "oa" && WIDE_KINDS.has(message.kind),
            time: world.timeOf(message.at),
            isNew: arrivals.isNew(message.id),
        })),
        now: world.now,
        follow: () => void world.run("follow", {}),
        say: (text) => world.run("messages", { text }),
        stickers: STICKERS.map((name) => ({
            name,
            id: `sticker-${name}`,
            picture: `${world.origin}/files/sticker-${name}`,
        })),
        send: (body) => void world.run("messages", body),
        press: (buttonId) => void world.run("press", { buttonId }),
        share: (body) => world.run("share-info", body),
    }
}
