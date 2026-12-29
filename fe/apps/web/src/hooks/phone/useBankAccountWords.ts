"use client"

import { useTranslations } from "next-intl"
import type { BankWords } from "@/modules/types"

/** The words of the screens that name both ends of a transfer and list an account. */
type AccountWords = Pick<
    BankWords,
    | "financeGroups"
    | "member"
    | "toReceiver"
    | "transferInfo"
    | "source"
    | "napas"
    | "cardNumber"
    | "accountAlias"
    | "suggestedBanks"
    | "sameSystem"
    | "fastTag"
    | "confirmTitle"
    | "confirmAll"
    | "checkCarefully"
    | "keyDone"
    | "tabFunctions"
    | "tabHistoryShort"
    | "tabInfo"
    | "recentDeals"
    | "twoWeeks"
    | "oneMonth"
    | "custom"
    | "scanShort"
    | "categoryFood"
    | "categoryBills"
    | "categoryTravel"
    | "keyNext"
    | "call"
>

/** Reads those words; apart from the rest only so that each file stays readable. */
export const useBankAccountWords = (): AccountWords => {
    const t = useTranslations("phones.bank")
    return {
        financeGroups: t("financeGroups"),
        member: t("member"),
        toReceiver: t("toReceiver"),
        transferInfo: t("transferInfo"),
        source: t("source"),
        napas: t("napas"),
        cardNumber: t("cardNumber"),
        accountAlias: t("accountAlias"),
        suggestedBanks: t("suggestedBanks"),
        sameSystem: t("sameSystem"),
        fastTag: t("fastTag"),
        confirmTitle: t("confirmTitle"),
        confirmAll: t("confirmAll"),
        checkCarefully: t("checkCarefully"),
        keyDone: t("keyDone"),
        tabFunctions: t("tabFunctions"),
        tabHistoryShort: t("tabHistoryShort"),
        tabInfo: t("tabInfo"),
        recentDeals: t("recentDeals"),
        twoWeeks: t("twoWeeks"),
        oneMonth: t("oneMonth"),
        custom: t("custom"),
        scanShort: t("scanShort"),
        categoryFood: t("categoryFood"),
        categoryBills: t("categoryBills"),
        categoryTravel: t("categoryTravel"),
        keyNext: t("keyNext"),
        call: t("call"),
    }
}
