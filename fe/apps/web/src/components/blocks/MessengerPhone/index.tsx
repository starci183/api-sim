"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, useMetaChat } from "@/hooks/phone"
import { MessengerPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The shop whose Page it is; the first shop when left out. */
type MessengerPhoneProps = { readonly shop?: string }

/** The Messenger chat with a shop's Page: what the person writes goes to the app, and its answers come back. */
export const MessengerPhone = (props: MessengerPhoneProps): ReactElement => {
    const t = useTranslations("phones.messenger")
    const sample = useTranslations("preview")
    const meta = useTranslations("phones.meta")
    const chat = useMetaChat("messenger", props.shop)
    return (
        <MessengerPhoneBase
            props={{
                page: chat.name,
                logo: chat.logo,
                initials: chat.initial,
                category: chat.category,
                greeting: chat.greeting,
                isVerified: chat.isVerified,
                startedAt: chat.startedAt,
                groups: groupsBySide(chat.messages),
                sent: chat.isLastMine && !chat.isSeen ? t("sentNow") : null,
                isSeen: chat.isSeen && chat.isLastMine,
                isTyping: chat.isTyping,
                replies: chat.replies,
                draft: chat.draft,
                screen: { label: sample("messenger.title"), clock: chat.clock, battery: BATTERY },
                note: {
                    isShown: chat.failedDelivery !== null,
                    title: meta("failedTitle"),
                    description: meta("failedDescription"),
                    retry: meta("retry"),
                    isPending: chat.isPending,
                },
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
                like: chat.like,
            }}
        />
    )
}
