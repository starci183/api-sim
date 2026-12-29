"use client"

import { useTranslations } from "next-intl"
import { bankMoneyOf, groupedOf } from "@/modules/banks"
import { staticsUrl } from "@/modules/config"
import { qrCellsOf, vietQrOf } from "@/modules/qr"
import type { BankActions, BankLine, BankPhoneView, BankSent, BankTheme, BankWords } from "@/modules/types"
import { SCANNED } from "./phone.shared"
import { useBankApp } from "./useBankApp"
import { useSepayBook } from "./useSepayBook"

/** What the bank app shows and reports. */
export interface BankPhoneModel {
    readonly props: BankPhoneView
    readonly on: BankActions
}

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The fixed words of the app; the word for the transfer text is the bank's. */
const wordsOf = (t: ReturnType<typeof useTranslations<"phones.bank">>, theme: BankTheme): BankWords => ({
    back: t("back"),
    loading: t("loading"),
    hello: t("hello"),
    account: t("account"),
    balance: t("balance"),
    showBalance: t("showBalance"),
    recent: t("recent"),
    banner: t("banner"),
    transfer: t("transfer"),
    scan: t("scan"),
    scanHint: t("scanHint"),
    useCode: t("useCode"),
    toBank: t("toBank"),
    receiver: t("receiver"),
    number: t("number"),
    holder: t("holder"),
    amount: t("amount"),
    next: t("next"),
    short: t("short"),
    checkTitle: t("checkTitle"),
    confirm: t("confirm"),
    receipt: t("receipt"),
    success: t("success"),
    bankName: t("bankName"),
    reference: t("reference"),
    time: t("time"),
    done: t("done"),
    history: t("history"),
    noHistory: t("noHistory"),
    change: t("change"),
    now: t("now"),
    simulated: t("simulated"),
    homeTab: t("homeTab"),
    qrCode: t("qrCode"),
    nets: t("nets"),
    more: t("more"),
    content: theme.words === "message" ? t("message") : t("content"),
    acts: {
        send: t("acts.send"),
        scan: t("acts.scan"),
        history: t("acts.history"),
        bill: t("acts.bill"),
        topup: t("acts.topup"),
        save: t("acts.save"),
        card: t("acts.card"),
        gift: t("acts.gift"),
    },
})

/** The customer's bank app, live: a transfer made here is one SePay sees. Nothing while the simulator does not answer. */
export const useBankPhone = (): BankPhoneModel | undefined => {
    const t = useTranslations("phones.bank")
    const book = useSepayBook()
    const app = useBankApp(book)
    const { theme } = app
    const lineOf = (sent: BankSent): BankLine => ({
        ...sent,
        amount: bankMoneyOf(theme, -sent.amount),
        time: book.when(sent.at),
    })
    const payee = book.account
    if (book.isDown) return undefined
    const cells = payee === undefined ? [] : qrCellsOf(vietQrOf({ bank: payee.bank, number: payee.number, ...SCANNED }))
    return {
        props: {
            screen: { label: t("label"), clock: book.clock, battery: BATTERY },
            stage: book.transfers === undefined ? "loading" : app.step,
            theme,
            statics: staticsUrl(),
            words: wordsOf(t, theme),
            person: book.person,
            payees: book.shop === undefined ? [] : book.shop.bankAccounts,
            payee,
            balance: bankMoneyOf(theme, app.balance),
            isBalanceShown: app.isBalanceShown,
            amount: groupedOf(app.amount, theme.money.group),
            money: bankMoneyOf(theme, Number(app.amount)),
            content: app.content,
            codeSize: cells.length,
            codePath: cells
                .flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])))
                .join(""),
            unit: theme.money.after.trim() || "VND",
            isReady: app.isReady,
            isShort: app.isShort,
            isPending: app.isSending,
            receipt: app.receipt === undefined ? undefined : lineOf(app.receipt),
            history: app.sent.map((sent) => lineOf(sent)),
        },
        on: {
            back: app.back,
            openForm: () => app.go("form"),
            openScan: () => app.go("scan"),
            openHistory: () => app.go("history"),
            useScanned: app.scan,
            choose: book.choose,
            writeAmount: app.writeAmount,
            writeContent: app.writeContent,
            review: () => app.go("confirm"),
            send: app.send,
            finish: () => app.go("home"),
            toggleBalance: app.toggleBalance,
        },
    }
}
