"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, initialsOf, useMetaTalk, usePhoneDraft } from "@/hooks/phone"
import { useVendorAccount } from "@/hooks/sim"
import { InstagramPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** Whether the chat is the one of the played person, or an invented one that reads nothing and goes nowhere. */
type InstagramPhoneProps = { readonly isLive?: boolean }

/** The direct messages with the shop's Instagram account. */
export const InstagramPhone = (props: InstagramPhoneProps): ReactElement | null => {
    const sampleWord = useTranslations("phones")
    const t = useTranslations("phones.instagram")
    const format = useFormatter()
    const account = useVendorAccount("meta")
    const talk = useMetaTalk("instagram", props.isLive === true)
    const line = usePhoneDraft(talk.say)
    const handle = account.handle === "" ? t("sampleHandle") : account.handle
    if (talk.isDown) return null
    return (
        <InstagramPhoneBase
            props={{
                name: account.name,
                handle,
                account: t("account", { handle }),
                facts: t("facts", { followers: format.number(account.followers, { notation: "compact" }) }),
                logo: account.logo,
                initials: initialsOf(account.name),
                isVerified: account.verified,
                greeting: account.greeting,
                startedAt: talk.startedAt,
                groups: groupsBySide(talk.messages),
                isSeen: talk.isSeen && talk.isLastMine,
                isTyping: talk.isTyping,
                replies: talk.replies,
                draft: line.draft,
                screen: { label: t("screen"), clock: talk.now, battery: BATTERY },
                words: {
                    back: t("back"),
                    call: t("call"),
                    video: t("video"),
                    profile: t("profile"),
                    thread: t("thread"),
                    camera: t("camera"),
                    record: t("record"),
                    picture: t("picture"),
                    sample: sampleWord("sample"),
                    emoji: t("emoji"),
                    placeholder: t("placeholder"),
                    send: t("send"),
                    typing: t("typing"),
                    seen: t("seen"),
                    photo: t("photo"),
                    replies: t("replies"),
                },
            }}
            on={{ write: line.write, submit: line.submit, tap: talk.tap, sendPicture: talk.sendPicture }}
        />
    )
}
