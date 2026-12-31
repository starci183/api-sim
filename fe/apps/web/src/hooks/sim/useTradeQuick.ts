"use client"

import { useTranslations } from "next-intl"
import type { QuickAct } from "@/modules/types"
import { useShopTrade } from "./useShopTrade"

/** The lines a chat offers, in the words a customer of this shop's trade would write; a goods shop keeps them as they are. */
export const useTradeQuick = (quick: ReadonlyArray<QuickAct>): ReadonlyArray<QuickAct> => {
    const t = useTranslations("workbench.quick.trade")
    const trade = useShopTrade()
    if (trade !== "hotel" && trade !== "dealer") return quick
    const said = (act: QuickAct, id: "size" | "hours" | "price"): QuickAct => {
        const text = t(`${trade}.${id}`)
        return { ...act, id, label: text, body: { ...act.body, text } }
    }
    // only the lines a chat writes: a picture, a start and the deeds of other vendors stay
    return quick.flatMap((act) => {
        if (act.action !== "messages" || (act.id !== "size" && act.id !== "hours")) return [act]
        const isLast = act.id === "hours" || !quick.some(({ id }) => id === "hours")
        return isLast ? [said(act, act.id), said(act, "price")] : [said(act, act.id)]
    })
}
