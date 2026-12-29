"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { usePhoneWorld, useVendorAccount } from "@/hooks/sim"
import type { SimulationActionBody, ZaloTalkMessage } from "@/modules/types"
import { zaloChatOf } from "@/modules/vendor-state"
import { useArrivals } from "./useArrivals"
import { useSampleTalk } from "./useSampleTalk"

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
    readonly isFollowing: boolean
    readonly messages: ReadonlyArray<ZaloTalkMessage>
    readonly now: string
    readonly follow: () => void
    /** Sends a line and says whether it was taken. */
    readonly say: (text: string) => Promise<boolean>
    readonly stickers: ReadonlyArray<ZaloSticker>
    /** Sends anything but a line; undefined in the sample, whose buttons then take no press. */
    readonly send: ((body: SimulationActionBody) => void) | undefined
}

/** A message that carries words alone. */
const PLAIN = { kind: "text", url: null, fileName: null, place: null } as const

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
                ...PLAIN,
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
    }
}

/** The chat of the played person with the Official Account, or the invented one: a sample asks the server for nothing. */
export const useZaloTalk = (isLive: boolean): ZaloTalk => {
    const sample = useSampleZaloTalk()
    const world = usePhoneWorld("zalo", isLive)
    const chat = zaloChatOf(world.state, world.personId)
    const arrivals = useArrivals(
        `${world.shop}:${world.personId}`,
        world.state === undefined || world.personId === "" ? undefined : chat.messages.map((message) => message.id),
    )
    if (!isLive) return sample
    return {
        isDown: world.isDown,
        person: world.person,
        isFollowing: chat.isFollowing,
        messages: chat.messages.map((message) => ({
            id: message.id,
            side: message.from === "oa" ? "account" : "person",
            kind: message.kind,
            text: message.text,
            url: message.url,
            fileName: message.fileName,
            place: message.location === null ? null : `${message.location.latitude}, ${message.location.longitude}`,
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
    }
}
