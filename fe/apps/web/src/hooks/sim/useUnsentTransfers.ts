"use client"

import { useTranslations } from "next-intl"
import type { WebhookRow } from "@/modules/types"
import { useLogWords } from "./useLogWords"

/** How many transfers are listed. */
const ROWS = 5

const transactionsOf = (state: unknown): ReadonlyArray<ReadonlyMap<string, unknown>> => {
    if (typeof state !== "object" || state === null || !("transactions" in state)) return []
    if (!Array.isArray(state.transactions)) return []
    return state.transactions.flatMap((each: unknown) =>
        typeof each === "object" && each !== null ? [new Map<string, unknown>(Object.entries(each))] : [],
    )
}

/** The bank transfers SePay recorded and sent nowhere, newest first, read from its own data. */
export const useUnsentTransfers = (): ((state: unknown) => ReadonlyArray<WebhookRow>) => {
    const t = useTranslations("workbench.received")
    const { times } = useLogWords()
    return (state) =>
        transactionsOf(state)
            .filter((each) => each.get("deliveryId") === null)
            .slice(0, ROWS)
            .map((each) => {
                const amountIn = Number(each.get("amountIn"))
                const isIn = amountIn > 0
                const amount = isIn ? amountIn : Number(each.get("amountOut"))
                return {
                    id: String(each.get("id")),
                    title: t(isIn ? "moneyIn" : "moneyOut", { amount }),
                    caption: [String(each.get("content")), times.exact(String(each.get("at")))].join(", "),
                    result: "open",
                    label: t("notSent"),
                }
            })
}
