"use client"

import { useTranslations } from "next-intl"
import type { BankWords } from "@/modules/types"

/** The words of the screens of a wallet that pays into a bank. */
type WalletWords = Pick<
    BankWords,
    | "searchService"
    | "bankSend"
    | "bankTitle"
    | "payCheck"
    | "sendCard"
    | "receiverName"
    | "accountOrCard"
    | "amountSend"
    | "collectNote"
    | "payNow"
    | "total"
    | "popularBanks"
    | "findBank"
    | "pasteShort"
    | "savedReceivers"
    | "templatesTab"
    | "offers"
    | "chooseCode"
    | "scanTitle"
    | "scanAll"
    | "advanced"
    | "payQr"
    | "scanTab"
    | "receiveQrTab"
    | "paidName"
    | "cardNumberShort"
>

/** Reads those words; apart from the rest only so that each file stays readable. */
export const useBankWalletWords = (): WalletWords => {
    const t = useTranslations("phones.bank")
    return {
        searchService: t("searchService"),
        bankSend: t("bankSend"),
        bankTitle: t("bankTitle"),
        payCheck: t("payCheck"),
        sendCard: t("sendCard"),
        receiverName: t("receiverName"),
        accountOrCard: t("accountOrCard"),
        amountSend: t("amountSend"),
        collectNote: t("collectNote"),
        payNow: t("payNow"),
        total: t("total"),
        popularBanks: t("popularBanks"),
        findBank: t("findBank"),
        pasteShort: t("pasteShort"),
        savedReceivers: t("savedReceivers"),
        templatesTab: t("templatesTab"),
        offers: t("offers"),
        chooseCode: t("chooseCode"),
        scanTitle: t("scanTitle"),
        scanAll: t("scanAll"),
        advanced: t("advanced"),
        payQr: t("payQr"),
        scanTab: t("scanTab"),
        receiveQrTab: t("receiveQrTab"),
        paidName: t("paidName"),
        cardNumberShort: t("cardNumberShort"),
    }
}
