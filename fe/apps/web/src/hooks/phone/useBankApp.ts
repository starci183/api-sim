"use client"

import { useState } from "react"
import { useBankStore } from "@/hooks/zustand/bank"
import { bankKeyOf, bankThemeOf, DIRECTORY } from "@/modules/banks"
import type { BankPayee, BankSent, BankStep, BankTheme } from "@/modules/types"
import { SCANNED } from "./phone.shared"
import type { SepayBook } from "./useSepayBook"

import { useBankOrder, type BankOrder } from "./useBankOrder"
import { useBankSwitches } from "./useBankSwitches"

/** The invented money every played person starts with, in VND. */
const OPENING_BALANCE = 500_000_000

const BACK: Readonly<Record<BankStep, BankStep>> = {
    home: "home",
    scan: "home",
    receivers: "home",
    receiver: "receivers",
    form: "home",
    confirm: "form",
    receipt: "home",
    history: "home",
    detail: "history",
}

const NONE: ReadonlyArray<BankSent> = []

/** The bank app: the step, what was typed, the person's bank and money. */
export interface BankApp extends Omit<BankOrder, "clear"> {
    readonly theme: BankTheme
    readonly step: BankStep
    /** The account the order pays: the chosen one, or the one the typed number and picked bank name. */
    readonly payee: BankPayee | undefined
    readonly balance: number
    /** What every played person starts with. */
    readonly opening: number
    readonly isBalanceShown: boolean
    /** The transfer that was just made. */
    readonly receipt: BankSent | undefined
    /** The newest first. */
    readonly sent: ReadonlyArray<BankSent>
    readonly isReady: boolean
    /** The amount is more than the person has. */
    readonly isShort: boolean
    readonly isSending: boolean
    readonly go: (step: BankStep) => void
    readonly back: () => void
    readonly scan: () => void
    readonly send: () => void
    readonly toggleBalance: () => void
    readonly isSaved: boolean
    readonly toggleSaved: () => void
    /** Fills in the words of the sample order. */
    readonly pasteContent: () => void
    readonly isNoticeShown: boolean
    readonly showNotice: (isShown: boolean) => void
}

/** The shop's own code read by the camera: the amount and words it asks for, and the account it names. */
const scanInto = (order: BankOrder, account: BankPayee | undefined): void => {
    order.writeAmount(String(SCANNED.amount))
    order.writeContent(SCANNED.content)
    if (!account) return
    order.writeNumber(account.number)
    order.pickBank(DIRECTORY.find((each) => bankKeyOf(each.short) === bankKeyOf(account.bank))?.code ?? "")
}

/** The transfer as the bank app keeps it, with a code of its own that begins with SIM. */
const entryOf = (to: BankPayee, asked: Pick<BankSent, "amount" | "content">, at: string): BankSent => ({
    ...asked,
    code: `SIM${Date.now().toString(36).toUpperCase().padStart(10, "0")}`,
    at,
    holder: to.holder,
    bank: to.bank,
    number: to.number,
})

/** What a person does in the bank app; the money goes through `book`. */
export const useBankApp = (book: SepayBook): BankApp => {
    const [step, setStep] = useState<BankStep>("home")
    const [receipt, setReceipt] = useState<BankSent>()
    const [isSending, setIsSending] = useState(false)
    const switches = useBankSwitches()
    const order = useBankOrder()
    const bank = useBankStore((state) => state.banks[book.personId])
    const sent = useBankStore((state) => state.sent[book.personId]) ?? NONE
    const spent = useBankStore((state) => state.spent[book.personId]) ?? 0
    const record = useBankStore((state) => state.record)
    const theme = bankThemeOf(bank)
    const balance = Math.max(0, OPENING_BALANCE - spent)
    const whole = Number(order.amount)
    const isShort = whole > balance
    const short = DIRECTORY.find((each) => each.code === order.bankCode)?.short ?? ""
    const payee =
        theme.flow.form === "filled"
            ? book.account
            : book.shop?.bankAccounts.find(
                  (each) => each.number === order.typed && bankKeyOf(each.bank) === bankKeyOf(short),
              )
    const isReady = whole > 0 && !isShort && order.content.trim() !== "" && payee !== undefined
    const send = async (to: BankPayee): Promise<void> => {
        const asked = { amount: whole, content: order.content.trim() }
        setIsSending(true)
        const isDone = await book.transfer(asked.amount, asked.content, to.number)
        setIsSending(false)
        if (!isDone) return
        const entry = entryOf(to, asked, book.instant())
        record(book.personId, entry)
        setReceipt(entry)
        setStep("receipt")
    }
    return {
        ...order,
        theme,
        step,
        payee,
        balance,
        opening: OPENING_BALANCE,
        isBalanceShown: theme.isHidden === switches.isToggled,
        isSaved: switches.isSaved,
        toggleSaved: switches.toggleSaved,
        pasteContent: () => {
            order.writeContent(SCANNED.content)
            setStep("form")
        },
        isNoticeShown: switches.isNoticeShown,
        showNotice: switches.showNotice,
        receipt,
        sent,
        isReady,
        isShort,
        isSending,
        go: (next) => {
            if (next === "home") order.clear()
            switches.showNotice(false)
            setStep(next)
        },
        back: () => setStep(BACK[step]),
        scan: () => {
            scanInto(order, book.account)
            setStep("form")
        },
        send: () => {
            if (isReady && !isSending && payee) void send(payee)
        },
        toggleBalance: switches.toggleBalance,
    }
}
