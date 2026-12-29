"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { initialsOf, useBankApp, useSepayBook, type BankStep } from "@/hooks/phone"
import { BankPhoneBase, type BankWords, type BankPayee } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The name on the bar of each screen. */
const titleOf = (stage: BankStep | "loading", words: BankWords): string =>
    ({
        loading: words.name,
        home: words.name,
        scan: words.scan,
        form: words.transfer,
        confirm: words.confirmTitle,
        receipt: words.receipt,
    })[stage]

/** The fixed words of the app. */
const wordsOf = (t: ReturnType<typeof useTranslations<"phones.bank">>): BankWords => ({
    name: t("name"),
    back: t("back"),
    hello: t("hello"),
    transfer: t("transfer"),
    scan: t("scan"),
    saved: t("saved"),
    scanHint: t("scanHint"),
    useCode: t("useCode"),
    to: t("to"),
    holder: t("holder"),
    bank: t("bank"),
    number: t("number"),
    amount: t("amount"),
    content: t("content"),
    next: t("next"),
    confirmTitle: t("confirmTitle"),
    confirm: t("confirm"),
    receipt: t("receipt"),
    success: t("success"),
    reference: t("reference"),
    time: t("time"),
    done: t("done"),
    loading: t("loading"),
})

/** The customer's bank app, live: a transfer made here is one SePay sees. */
export const BankPhone = (): ReactElement | null => {
    const t = useTranslations("phones.bank")
    const book = useSepayBook()
    const app = useBankApp(book)
    const payees: ReadonlyArray<BankPayee> = (book.shop?.bankAccounts ?? []).map((each) => ({
        id: each.id,
        holder: each.holder,
        bank: each.bank,
        number: each.number,
        initials: initialsOf(each.holder),
    }))
    const { receipt } = app
    const stage = book.transfers === undefined ? "loading" : app.step
    const words = wordsOf(t)
    if (book.isDown) return null
    return (
        <BankPhoneBase
            props={{
                screen: { label: t("label"), clock: book.clock, battery: BATTERY },
                stage,
                title: titleOf(stage, words),
                person: book.person,
                payees,
                payee: payees.find((each) => each.id === book.account?.id),
                amount: app.amount,
                money: book.money(Number(app.amount)),
                content: app.content,
                receipt:
                    receipt === undefined
                        ? undefined
                        : {
                              amount: book.money(receipt.amountIn),
                              content: receipt.content,
                              reference: receipt.reference,
                              time: book.when(receipt.at),
                          },
                isReady: app.isReady,
                isPending: app.isSending,
                words,
            }}
            on={{
                back: app.back,
                transfer: () => app.go("form"),
                openScan: () => app.go("scan"),
                useScanned: app.scan,
                choose: (id) => {
                    book.choose(id)
                    if (app.step === "home") app.go("form")
                },
                writeAmount: app.writeAmount,
                writeContent: app.writeContent,
                review: () => app.go("confirm"),
                send: app.send,
                finish: () => app.go("home"),
            }}
        />
    )
}
