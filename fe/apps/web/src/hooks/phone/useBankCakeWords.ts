"use client"

import { useTranslations } from "next-intl"
import type { BankWords } from "@/modules/types"

/** The words of the screens that choose where money goes and sum it up before it leaves. */
type CakeWords = Pick<
    BankWords,
    | "personalTab"
    | "businessTab"
    | "mainAccount"
    | "loanCard"
    | "sendTo"
    | "toCake"
    | "toCakeHint"
    | "toOther"
    | "toOtherHint"
    | "toCard"
    | "toCardHint"
    | "byAi"
    | "byAiHint"
    | "sendToNumber"
    | "receivingBank"
    | "numberField"
    | "available"
    | "noteField"
    | "noteRule"
    | "quickBreakfast"
    | "quickLunch"
    | "quickDinner"
    | "quickCoffee"
    | "summary"
    | "receivingAccount"
    | "dealType"
    | "dealFast"
    | "recentReceivers"
>

/** Reads those words; apart from the rest only so that each file stays readable. */
export const useBankCakeWords = (): CakeWords => {
    const t = useTranslations("phones.bank")
    return {
        personalTab: t("personalTab"),
        businessTab: t("businessTab"),
        mainAccount: t("mainAccount"),
        loanCard: t("loanCard"),
        sendTo: t("sendTo"),
        toCake: t("toCake"),
        toCakeHint: t("toCakeHint"),
        toOther: t("toOther"),
        toOtherHint: t("toOtherHint"),
        toCard: t("toCard"),
        toCardHint: t("toCardHint"),
        byAi: t("byAi"),
        byAiHint: t("byAiHint"),
        sendToNumber: t("sendToNumber"),
        receivingBank: t("receivingBank"),
        numberField: t("numberField"),
        available: t("available"),
        noteField: t("noteField"),
        noteRule: t("noteRule"),
        quickBreakfast: t("quickBreakfast"),
        quickLunch: t("quickLunch"),
        quickDinner: t("quickDinner"),
        quickCoffee: t("quickCoffee"),
        summary: t("summary"),
        receivingAccount: t("receivingAccount"),
        dealType: t("dealType"),
        dealFast: t("dealFast"),
        recentReceivers: t("recentReceivers"),
    }
}
