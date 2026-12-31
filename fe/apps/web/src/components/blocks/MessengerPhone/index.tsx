"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, initialsOf, useMetaTalk, usePhoneDraft } from "@/hooks/phone"
import { useVendorAccount } from "@/hooks/sim"
import { MessengerPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/**
 * `isLive`: the chat of the played person, or an invented one that reads nothing and goes nowhere. `opensAtTop`: the chat
 * shows its beginning, which is what the settings beside it change.
 */
type MessengerPhoneProps = { readonly isLive?: boolean; readonly opensAtTop?: boolean }

/** The Messenger chat with the shop's Page. */
export const MessengerPhone = (props: MessengerPhoneProps): ReactElement | null => {
    const sampleWord = useTranslations("phones")
    const t = useTranslations("phones.messenger")
    const account = useVendorAccount("meta")
    const talk = useMetaTalk("messenger", props.isLive === true)
    const line = usePhoneDraft(talk.say)
    if (talk.isDown) return null
    return (
        <MessengerPhoneBase
            props={{
                page: account.name,
                logo: account.logo,
                initials: initialsOf(account.name),
                category: account.kind,
                greeting: account.greeting,
                isVerified: account.verified,
                startedAt: talk.startedAt,
                groups: groupsBySide(talk.messages),
                topOf: props.opensAtTop === true ? account.greeting : undefined,
                sent: talk.isLastMine && !talk.isSeen ? t("sentNow") : null,
                isSeen: talk.isSeen && talk.isLastMine,
                isTyping: talk.isTyping,
                replies: talk.replies,
                draft: line.draft,
                screen: { label: t("screen"), clock: talk.now, battery: BATTERY },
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
                    sample: sampleWord("sample"),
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
                write: line.write,
                submit: line.submit,
                tap: talk.tap,
                sendPicture: talk.sendPicture,
                like: talk.like,
            }}
        />
    )
}
