"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, initialsOf, usePhoneDraft, useZaloTalk, useZaloTray } from "@/hooks/phone"
import { useVendorAccount } from "@/hooks/sim"
import { ZaloPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/**
 * `isLive`: the chat of the played person, or an invented one that reads nothing and goes nowhere. `opensAtTop`: the chat
 * shows its beginning, which is what the settings beside it change.
 */
type ZaloPhoneProps = { readonly isLive?: boolean; readonly opensAtTop?: boolean }

/** The chat with a Zalo Official Account. */
export const ZaloPhone = (props: ZaloPhoneProps): ReactElement | null => {
    const t = useTranslations("phones.zalo")
    const account = useVendorAccount("zalo")
    const isLive = props.isLive === true
    const talk = useZaloTalk(isLive)
    const line = usePhoneDraft(talk.say)
    const tray = useZaloTray(talk)
    const { send } = talk
    if (talk.isDown) return null
    return (
        <ZaloPhoneBase
            props={{
                account: account.name,
                picture: account.logo,
                isVerified: account.verified,
                initials: initialsOf(account.name),
                isFollowing: talk.isFollowing,
                welcome: {
                    title: t("welcome", { account: account.name }),
                    text: `${t("hello", { person: talk.person })}\n${account.greeting}`,
                    act: t("ask"),
                },
                groups: groupsBySide(talk.messages),
                topOf: props.opensAtTop === true ? account.greeting : undefined,
                draft: line.draft,
                canSendAll: send !== undefined,
                tray: tray.tray,
                messageWords: {
                    react: t("react"),
                    picture: t("kinds.image"),
                    sticker: t("kinds.sticker"),
                    place: t("kinds.location"),
                },
                screen: { label: t("screen"), clock: talk.now, battery: BATTERY },
                words: {
                    back: t("back"),
                    verified: t("verified"),
                    accountKind: t("accountKind"),
                    info: t("info"),
                    call: t("call"),
                    menu: t("menu"),
                    follow: t("follow"),
                    thread: t("thread"),
                    sticker: t("sticker"),
                    placeholder: t("placeholder"),
                    more: t("more"),
                    record: t("record"),
                    picture: t("picture"),
                    send: t("send"),
                },
            }}
            on={{
                follow: talk.follow,
                write: line.write,
                submit: line.submit,
                take: (act) => void talk.say(act),
                open: tray.open,
                pick: tray.pick,
                sendPicture: (picture) => send?.({ kind: "image", picture }),
            }}
        />
    )
}
