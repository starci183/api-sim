"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import type { ZaloDetails, ZaloDetailsPage } from "@/modules/types"
import type { ZaloTalk } from "./useZaloTalk"

/** The page a person writes their details on. */
export interface ZaloDetailsRead {
    /** Null while it is closed. */
    readonly page: ZaloDetailsPage | null
    readonly open: (messageId: string) => void
    readonly close: () => void
    readonly write: (name: keyof ZaloDetails, value: string) => void
    /** Sends them and closes the page; it stays open when they were not taken. */
    readonly submit: () => void
}

const EMPTY: ZaloDetails = { name: "", phone: "", address: "", ward: "", city: "", birthday: "", gender: "" }

const GENDERS = ["male", "female"] as const

const DAY = /^\d{2}\/\d{2}\/\d{4}$/

/** What the page says and shows; everything Zalo needs must be written, and a birthday must read as a day. */
const usePage = (account: string, values: ZaloDetails): ZaloDetailsPage => {
    const t = useTranslations("phones.zalo.request")
    const { name, phone, address, ward, city, birthday } = values
    return {
        account,
        values,
        isReady:
            [name, phone, address, ward, city].every((value) => value.trim() !== "") &&
            (birthday === "" || DAY.test(birthday)),
        genders: GENDERS.map((value) => ({ value, label: t(value) })),
        words: {
            title: t("share"),
            close: t("close"),
            send: t("send", { account }),
            name: t("name"),
            phone: t("phone"),
            address: t("address"),
            ward: t("ward"),
            city: t("city"),
            birthday: t("birthday"),
            gender: t("gender"),
        },
    }
}

/** The details of the played person on the card that asks for them; it opens on the name and the number they have. */
export const useZaloDetails = (
    talk: Pick<ZaloTalk, "messages" | "person" | "phone" | "share">,
    account: string,
): ZaloDetailsRead => {
    const { messages, person, phone, share } = talk
    const [cardId, setCardId] = useState<string | null>(null)
    const [values, setValues] = useState(EMPTY)
    const page = usePage(account, values)
    // another person has other cards, and an answered one is asked of no more
    const card = messages.find((message) => message.id === cardId && !message.isAnswered)
    return {
        page: card === undefined ? null : page,
        open: (messageId) => {
            setValues({ ...EMPTY, name: person, phone })
            setCardId(messageId)
        },
        close: () => setCardId(null),
        write: (name, value) => setValues((before) => ({ ...before, [name]: value })),
        submit: () => {
            if (card === undefined || !page.isReady || share === undefined) return
            // a field left empty is not sent
            const given = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ""))
            void share({ messageId: card.id, ...given }).then((isDone) => {
                if (isDone) setCardId(null)
            })
        },
    }
}
