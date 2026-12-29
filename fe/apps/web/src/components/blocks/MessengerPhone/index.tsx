"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, useSampleTalk, useShopFace } from "@/hooks/phone"
import { MessengerPhoneBase, type MessengerMessage } from "./component"

/** The lines of the sample and who says each. The words stand in the catalog under the same names. */
const LINES = [
    { id: "hello", side: "person" },
    { id: "answer", side: "page" },
    { id: "price", side: "page" },
    { id: "order", side: "person" },
] as const

/** How many other chats wait in the sample, and how long ago its last line was sent. */
const UNREAD = 3
const SENT_MINUTES_AGO = 2

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** Whether the phone shows the shop on screen instead of the sample. */
type MessengerPhoneProps = { readonly isCurrentShop?: boolean }

/** The Messenger chat with a sample Page: what a person writes is added to the talk and goes nowhere. */
export const MessengerPhone = (props: MessengerPhoneProps): ReactElement => {
    const t = useTranslations("phones.messenger")
    const sample = useTranslations("preview")
    const talk = useSampleTalk()
    const heading = useTranslations("workbench.setup")
    const face = useShopFace("facebook", props.isCurrentShop === true)
    // the sample talk names the sample shop, so a phone of one's own shop starts with its own greeting
    const greeting =
        face === undefined || face.greeting === ""
            ? []
            : [{ id: "greeting", side: "page" as const, text: face.greeting }]
    const lines =
        props.isCurrentShop === true
            ? greeting
            : LINES.map((line) => ({ ...line, text: sample(`messenger.lines.${line.id}`) }))
    return (
        <MessengerPhoneBase
            props={{
                page: face?.name ?? sample("shop"),
                initials: face?.initials ?? sample("initials"),
                picture: face?.picture,
                category: face === undefined ? sample("messenger.category") : face.kind,
                unread: UNREAD,
                startedAt: talk.clock("12:58"),
                groups: groupsBySide<MessengerMessage>([
                    ...lines,
                    ...talk.said.map((text, index) => ({ id: `mine-${index}`, side: "person" as const, text })),
                ]),
                sent: t("sent", { minutes: talk.said.length === 0 ? SENT_MINUTES_AGO : 0 }),
                draft: talk.draft,
                heading: props.isCurrentShop === true ? heading("preview") : undefined,
                screen: { label: sample("messenger.title"), clock: talk.clock("13:20"), battery: BATTERY },
                words: {
                    back: t("back"),
                    kind: t("kind"),
                    privacy: t("privacy"),
                    unfollow: t("unfollow"),
                    info: t("info"),
                    profile: t("profile"),
                    thread: t("thread"),
                    add: t("add"),
                    camera: t("camera"),
                    picture: t("picture"),
                    record: t("record"),
                    placeholder: t("placeholder"),
                    emoji: t("emoji"),
                    like: t("like"),
                    send: t("send"),
                },
            }}
            on={{
                write: talk.write,
                submit: talk.submit,
            }}
        />
    )
}
