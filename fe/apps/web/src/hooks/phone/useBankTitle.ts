"use client"

import type { BankStep, BankTheme } from "@/modules/types"
import { useBankWords } from "./useBankWords"

/** The name on the bar of a screen under the home; which words say it is the bank's own flow. */
export const useBankTitle = (theme: BankTheme, step: BankStep): string => {
    const words = useBankWords(theme)
    const { flow } = theme
    const plain = theme.words === "message" ? words.toBank : words.transfer
    const domestic = { filled: words.acts.domestic, picked: words.acts.domestic, staged: words.acts.domestic }
    const own = {
        stacked: words.acts.domestic,
        sectioned: words.acts.domestic,
        carded: words.acts.domestic,
        underlined: words.acts.domestic,
        sentence: words.acts.domestic,
        chat: words.acts.domestic,
    }
    const forms = {
        filled: plain,
        picked: words.acts.domestic,
        staged: words.acts.domestic,
        banner: words.bankTitle,
        floating: words.sendToNumber,
        ...own,
    }
    const checks = {
        cards: words.checkTitle,
        rows: words.acts.domestic,
        parties: words.confirmTitle,
        sheet: words.payCheck,
        summary: words.summary,
        listed: words.checkTitle,
        blocks: words.checkTitle,
        framed: words.checkTitle,
        paired: words.checkTitle,
        overlay: words.checkTitle,
        spoken: words.checkTitle,
    }
    const scans = {
        frame: words.scan,
        camera: words.scan,
        zoom: words.scanShort,
        lens: words.scanTitle,
        viewfinder: words.scan,
    }
    return {
        home: theme.name,
        scan: scans[flow.scan],
        receivers: { ...domestic, ...own, banner: words.bankSend, floating: words.sendTo }[flow.form],
        form: forms[flow.form],
        confirm: checks[flow.check],
        receipt: words.receipt,
        history: flow.history === "list" ? words.history : words.paymentAccount,
        receiver: words.receiverTitle,
        detail: words.detailTitle,
    }[step]
}
