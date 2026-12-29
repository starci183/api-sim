"use client"

import type { BankStep, BankTheme } from "@/modules/types"
import { useBankWords } from "./useBankWords"

/** The name on the bar of a screen under the home; which words say it is the bank's own flow. */
export const useBankTitle = (theme: BankTheme, step: BankStep): string => {
    const words = useBankWords(theme)
    const { flow } = theme
    const plain = theme.words === "message" ? words.toBank : words.transfer
    const forms = { filled: plain, picked: words.acts.domestic, staged: words.acts.domestic, banner: words.bankTitle }
    const checks = {
        cards: words.checkTitle,
        rows: words.acts.domestic,
        parties: words.confirmTitle,
        sheet: words.safePay,
    }
    const scans = { frame: words.scan, camera: words.scan, zoom: words.scanShort, lens: words.scanTitle }
    return {
        home: theme.name,
        scan: scans[flow.scan],
        receivers: flow.form === "banner" ? words.bankSend : words.acts.domestic,
        form: forms[flow.form],
        confirm: checks[flow.check],
        receipt: words.receipt,
        history: flow.history === "list" ? words.history : words.paymentAccount,
        receiver: words.receiverTitle,
        detail: words.detailTitle,
    }[step]
}
