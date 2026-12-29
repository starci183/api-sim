"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { groupsBySide, useSampleTalk } from "@/hooks/phone"
import { ZaloPhoneBase, type ZaloMessage } from "./component"

/** The lines of the sample: who says each and when. The words stand in the catalog under the same names. */
const LINES = [
    { id: "received", side: "account", time: "12:30" },
    { id: "ask", side: "person", time: "12:42" },
    { id: "again", side: "account", time: "12:42" },
    { id: "greeting", side: "account", time: "12:43" },
    { id: "offer", side: "account", time: "13:13" },
] as const

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The chat with a sample Official Account: what a person writes is added to the talk and goes nowhere. */
export const ZaloPhone = (): ReactElement => {
    const t = useTranslations("phones.zalo")
    const sample = useTranslations("preview")
    const [isFollowing, setIsFollowing] = useState(false)
    const talk = useSampleTalk()
    const now = talk.clock("13:20")
    return (
        <ZaloPhoneBase
            props={{
                account: sample("shop"),
                initials: sample("initials"),
                isFollowing,
                welcome: {
                    title: sample("zalo.welcome.title"),
                    text: sample("zalo.welcome.text"),
                    act: sample("zalo.welcome.act"),
                },
                groups: groupsBySide<ZaloMessage>([
                    ...LINES.map((line) => ({
                        ...line,
                        text: sample(`zalo.lines.${line.id}`),
                        time: talk.clock(line.time),
                    })),
                    ...talk.said.map((text, index) => ({
                        id: `mine-${index}`,
                        side: "person" as const,
                        text,
                        time: now,
                    })),
                ]),
                draft: talk.draft,
                screen: { label: sample("zalo.title"), clock: now, battery: BATTERY },
                words: {
                    back: t("back"),
                    verified: t("verified"),
                    accountKind: t("accountKind"),
                    info: t("info"),
                    call: t("call"),
                    menu: t("menu"),
                    follow: t("follow"),
                    thread: t("thread"),
                    react: t("react"),
                    sticker: t("sticker"),
                    placeholder: t("placeholder"),
                    more: t("more"),
                    record: t("record"),
                    picture: t("picture"),
                    send: t("send"),
                },
            }}
            on={{
                follow: () => setIsFollowing(true),
                write: talk.write,
                submit: talk.submit,
                take: talk.say,
            }}
        />
    )
}
