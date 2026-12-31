"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { groupsBySide, initialsOf, usePhoneDraft, useTelegramTalk } from "@/hooks/phone"
import { useVendorAccount } from "@/hooks/sim"
import type { TelegramKey } from "@/modules/types"
import { TelegramPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** Whether the chat is the one of the played person, or an invented one that reads nothing and goes nowhere. */
type TelegramPhoneProps = { readonly isLive?: boolean }

/** The private chat with the shop's Telegram bot. */
export const TelegramPhone = (props: TelegramPhoneProps): ReactElement | null => {
    const sampleWord = useTranslations("phones")
    const t = useTranslations("phones.telegram")
    const account = useVendorAccount("telegram")
    const talk = useTelegramTalk(props.isLive === true)
    const line = usePhoneDraft(talk.say)
    if (talk.isDown) return null
    const press = ({ id, kind, value }: TelegramKey): void => {
        if (kind === "copy") void navigator.clipboard.writeText(value)
        else talk.press(id)
    }
    return (
        <TelegramPhoneBase
            props={{
                bot: account.name,
                picture: account.logo ?? undefined,
                initials: initialsOf(account.name),
                state: talk.doing === null ? t("bot") : t(`doing.${talk.doing}`),
                isDoing: talk.doing !== null,
                about: account.greeting || account.description,
                isNew: talk.stage === "new",
                isOpen: talk.stage === "open",
                isPressable: talk.isPressable,
                groups: groupsBySide(talk.messages),
                board: talk.board,
                reply: talk.reply,
                notice: talk.notice,
                hint: talk.hint || t("placeholder"),
                draft: line.draft,
                screen: { label: t("screen"), clock: talk.now, battery: BATTERY },
                words: {
                    back: t("back"),
                    thread: t("thread"),
                    about: t("about"),
                    begin: t(talk.stage === "blocked" ? "restart" : "start"),
                    attach: t("attach"),
                    record: t("record"),
                    send: t("send"),
                    board: t("board"),
                    close: t("close"),
                    picture: t("photo"),
                    sample: sampleWord("sample"),
                    keys: t("keys"),
                    edited: t("edited"),
                    taken: t("taken"),
                    kept: t("kept"),
                },
            }}
            on={{
                begin: talk.begin,
                write: line.write,
                submit: line.submit,
                say: (text) => void talk.say(text),
                press,
                sendPicture: talk.sendPicture,
                closeNotice: talk.closeNotice,
            }}
        />
    )
}
