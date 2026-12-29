"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import type { ZaloTrayView } from "@/modules/types"
import type { ZaloTalk } from "./useZaloTalk"

/** What stands open under the field of the Zalo chat. */
export interface ZaloTrayRead {
    /** Null while nothing is open. */
    readonly tray: ZaloTrayView | null
    /** Opens one of the two, or closes it when it is open. */
    readonly open: (kind: ZaloTrayView["kind"]) => void
    /** Sends what was pressed and closes. */
    readonly pick: (id: string) => void
}

/** The two trays: the stickers, and what else can be sent. */
export const useZaloTray = ({ stickers, send }: Pick<ZaloTalk, "stickers" | "send">): ZaloTrayRead => {
    const t = useTranslations("phones.zalo")
    const [opened, setOpened] = useState<ZaloTrayView["kind"] | null>(null)
    const trays: Readonly<Record<ZaloTrayView["kind"], ZaloTrayView>> = {
        stickers: {
            kind: "stickers",
            label: t("sticker"),
            items: stickers.map(({ id, name, picture }) => ({ id, picture, label: t(`stickers.${name}`) })),
        },
        more: {
            kind: "more",
            label: t("more"),
            items: [
                { id: "location", label: t("kinds.location") },
                { id: "file", label: t("document") },
            ],
        },
    }
    return {
        tray: opened === null ? null : trays[opened],
        open: (kind) => setOpened(opened === kind ? null : kind),
        pick: (id) => {
            send?.(opened === "stickers" ? { kind: "sticker", text: id } : { kind: id })
            setOpened(null)
        },
    }
}
