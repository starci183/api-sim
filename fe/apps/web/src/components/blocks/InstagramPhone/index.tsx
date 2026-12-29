"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, useMetaChat } from "@/hooks/phone"
import { InstagramPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The shop whose account it is; the first shop when left out. */
type InstagramPhoneProps = { readonly shop?: string }

/** The direct messages with a shop's Instagram account: what the person writes goes to the app, and its answers come back. */
export const InstagramPhone = (props: InstagramPhoneProps): ReactElement => {
    const t = useTranslations("phones.instagram")
    const sample = useTranslations("preview")
    const meta = useTranslations("phones.meta")
    const format = useFormatter()
    const chat = useMetaChat("instagram", props.shop)
    return (
        <InstagramPhoneBase
            props={{
                name: chat.name,
                handle: chat.handle,
                account: t("account", { handle: chat.handle }),
                facts: t("facts", {
                    followers: format.number(chat.followers, { notation: "compact" }),
                    posts: chat.posts,
                }),
                logo: chat.logo,
                initials: chat.initial,
                isVerified: chat.isVerified,
                greeting: chat.greeting,
                startedAt: chat.startedAt,
                groups: groupsBySide(chat.messages),
                isSeen: chat.isSeen && chat.isLastMine,
                isTyping: chat.isTyping,
                replies: chat.replies,
                draft: chat.draft,
                screen: { label: sample("instagram.title"), clock: chat.clock, battery: BATTERY },
                note: {
                    isShown: chat.failedDelivery !== null,
                    title: meta("failedTitle"),
                    description: meta("failedDescription"),
                    retry: meta("retry"),
                    isPending: chat.isPending,
                },
                words: {
                    back: t("back"),
                    call: t("call"),
                    video: t("video"),
                    profile: t("profile"),
                    thread: t("thread"),
                    camera: t("camera"),
                    record: t("record"),
                    picture: t("picture"),
                    emoji: t("emoji"),
                    placeholder: t("placeholder"),
                    send: t("send"),
                    typing: t("typing"),
                    seen: t("seen"),
                    photo: t("photo"),
                    replies: t("replies"),
                },
            }}
            on={{
                write: chat.write,
                submit: chat.submit,
                tap: chat.tap,
                sendPicture: chat.sendPicture,
                retry: () => (chat.failedDelivery === null ? undefined : chat.replay(chat.failedDelivery)),
            }}
        />
    )
}
