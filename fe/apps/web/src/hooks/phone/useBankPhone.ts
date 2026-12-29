"use client"

import { useTranslations } from "next-intl"
import { bankMoneyOf, groupedOf, spellOf } from "@/modules/banks"
import { staticsUrl } from "@/modules/config"
import { qrCellsOf, vietQrOf } from "@/modules/qr"
import type { BankAct, BankActions, BankPhoneView, BankStep } from "@/modules/types"
import { SCANNED } from "./phone.shared"
import { useBankApp } from "./useBankApp"
import { useBankHistory } from "./useBankHistory"
import { useBankWords } from "./useBankWords"
import { useSepayBook } from "./useSepayBook"

/** What the bank app shows and reports. */
export interface BankPhoneModel {
    readonly props: BankPhoneView
    readonly on: BankActions
}

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The made-up account number of a played person: ten digits that stay the same for them. */
const numberOf = (personId: string): string =>
    `10${String([...personId].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 100_000_000, 7)).padStart(8, "0")}`

/** What a thing of the app leads to; anything else is not played. */
const LEADS: Readonly<Partial<Record<BankAct, BankStep>>> = {
    send: "form",
    domestic: "form",
    sendBank: "form",
    scan: "scan",
    pay: "scan",
    history: "history",
    lookup: "history",
}

/** The customer's bank app, live: a transfer made here is one SePay sees. Nothing while the simulator does not answer. */
export const useBankPhone = (): BankPhoneModel | undefined => {
    const t = useTranslations("phones.bank")
    const book = useSepayBook()
    const app = useBankApp(book)
    const { theme } = app
    const words = useBankWords(theme)
    const { history, receipt } = useBankHistory(app, book.when)
    const payee = book.account
    const own = numberOf(book.personId)
    const open = (): void => app.go(theme.hasReceivers && app.step === "home" ? "receivers" : "form")
    if (book.isDown) return undefined
    const cells = payee === undefined ? [] : qrCellsOf(vietQrOf({ bank: payee.bank, number: payee.number, ...SCANNED }))
    return {
        props: {
            screen: { label: t("label"), clock: book.clock, battery: BATTERY },
            stage: book.transfers === undefined ? "loading" : app.step,
            theme,
            statics: staticsUrl(),
            words,
            person: book.person,
            payees: book.shop === undefined ? [] : book.shop.bankAccounts,
            payee,
            balance: bankMoneyOf(theme, app.balance),
            isBalanceShown: app.isBalanceShown,
            ownNumber: own,
            maskedNumber: `\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 ${own.slice(-4)}`,
            spelled: theme.id === "momo" ? spellOf(Number(app.amount), t("spell").split(",")) : "",
            isSaved: app.isSaved,
            isNoticeShown: app.isNoticeShown,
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
            receipt,
            history,
        },
        on: {
            back: app.back,
            act: (act) => {
                const step = LEADS[act]
                if (step === undefined) return app.showNotice(true)
                if (step === "form") return open()
                app.go(step)
            },
            openForm: open,
            toggleSaved: app.toggleSaved,
            pasteContent: app.pasteContent,
            closeNotice: () => app.showNotice(false),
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
