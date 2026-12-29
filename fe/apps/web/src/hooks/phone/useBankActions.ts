"use client"

import { useTranslations } from "next-intl"
import { bankKeyOf, DIRECTORY, plainOf } from "@/modules/banks"
import type { BankAct, BankActions, BankStep } from "@/modules/types"
import type { BankApp } from "./useBankApp"
import { useBankOwnWords } from "./useBankOwnWords"
import type { SepayBook } from "./useSepayBook"

/** What a thing of the app leads to; anything else is not played. */
const LEADS: Readonly<Partial<Record<BankAct, BankStep>>> = {
    send: "form",
    domestic: "form",
    sendBank: "form",
    scan: "scan",
    pay: "scan",
    history: "history",
    lookup: "history",
    deals: "history",
}

/** What the bank app reports, done. */
export const useBankActions = (book: SepayBook, app: BankApp): BankActions => {
    const t = useTranslations("phones.bank")
    const { theme } = app
    const ownText = useBankOwnWords(theme).words?.transferWords
    const open = (): void => {
        if (theme.flow.form !== "filled" && app.content === "") {
            const name = plainOf(book.person).toUpperCase()
            const key = theme.words === "message" ? "transferMomo" : "transferWords"
            app.writeContent(ownText === undefined ? t(key, { name }) : ownText.replace("{name}", name))
        }
        if (theme.hasReceivers && app.step === "home") return app.go("receivers")
        app.go(theme.flow.form === "staged" && app.step === "receivers" ? "receiver" : "form")
    }
    return {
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
        choose: (id) => {
            book.choose(id)
            const account = book.shop?.bankAccounts.find((each) => each.id === id)
            if (theme.flow.form === "filled" || account === undefined) return
            app.writeNumber(account.number)
            app.pickBank(DIRECTORY.find((each) => bankKeyOf(each.short) === bankKeyOf(account.bank))?.code ?? "")
            if (app.step === "receivers") app.go("form")
        },
        openSheet: app.openSheet,
        closeSheet: () => app.openSheet(undefined),
        writeSearch: app.writeSearch,
        pickBank: app.pickBank,
        writeNumber: app.writeNumber,
        clearAmount: () => app.writeAmount(""),
        showPad: app.showPad,
        pressKey: app.pressKey,
        chooseTab: app.chooseTab,
        openLine: (code) => {
            app.openLine(code)
            app.go("detail")
        },
        writeAmount: app.writeAmount,
        writeContent: app.writeContent,
        review: () => app.go("confirm"),
        send: app.send,
        finish: () => app.go("home"),
        toggleBalance: app.toggleBalance,
    }
}
