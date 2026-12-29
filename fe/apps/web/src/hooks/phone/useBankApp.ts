"use client"

import { useState } from "react"
import { useBankStore } from "@/hooks/zustand/bank"
import { bankThemeOf } from "@/modules/banks"
import type { BankSent, BankStep, BankTheme } from "@/modules/types"
import { SCANNED } from "./phone.shared"
import type { SepayBook } from "./useSepayBook"

import { useBankSwitches } from "./useBankSwitches"

/** The most digits of an amount typed into the bank app. */
const AMOUNT_DIGITS = 12

/** The invented money every played person starts with, in VND. */
const OPENING_BALANCE = 500_000_000

const BACK: Readonly<Record<BankStep, BankStep>> = {
    home: "home",
    scan: "home",
    receivers: "home",
    form: "home",
    confirm: "form",
    receipt: "home",
    history: "home",
}

const NONE: ReadonlyArray<BankSent> = []

/** The bank app: the step, what was typed, the person's bank and money. */
export interface BankApp {
    readonly theme: BankTheme
    readonly step: BankStep
    /** The amount as typed, digits only. */
    readonly amount: string
    readonly content: string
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
    readonly writeAmount: (typed: string) => void
    readonly writeContent: (typed: string) => void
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

/** What a person does in the bank app; the money goes through `book`. */
export const useBankApp = (book: SepayBook): BankApp => {
    const [step, setStep] = useState<BankStep>("home")
    const [amount, setAmount] = useState("")
    const [content, setContent] = useState("")
    const [receipt, setReceipt] = useState<BankSent>()
    const [isSending, setIsSending] = useState(false)
    const switches = useBankSwitches()
    const bank = useBankStore((state) => state.banks[book.personId])
    const sent = useBankStore((state) => state.sent[book.personId]) ?? NONE
    const spent = useBankStore((state) => state.spent[book.personId]) ?? 0
    const record = useBankStore((state) => state.record)
    const theme = bankThemeOf(bank)
    const balance = Math.max(0, OPENING_BALANCE - spent)
    const whole = Number(amount)
    const isShort = whole > balance
    const isReady = whole > 0 && !isShort && content.trim() !== "" && book.account !== undefined
    const send = async (): Promise<void> => {
        const to = book.account
        if (to === undefined) return
        const asked = { amount: whole, content: content.trim() }
        setIsSending(true)
        const isDone = await book.transfer(asked.amount, asked.content)
        setIsSending(false)
        if (!isDone) return
        const entry: BankSent = {
            ...asked,
            code: `SIM${Date.now().toString(36).toUpperCase().padStart(10, "0")}`,
            at: book.instant(),
            holder: to.holder,
            bank: to.bank,
            number: to.number,
        }
        record(book.personId, entry)
        setReceipt(entry)
        setStep("receipt")
    }
    return {
        theme,
        step,
        amount,
        content,
        balance,
        opening: OPENING_BALANCE,
        isBalanceShown: theme.isHidden === switches.isToggled,
        isSaved: switches.isSaved,
        toggleSaved: switches.toggleSaved,
        pasteContent: () => {
            setContent(SCANNED.content)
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
            if (next === "home") {
                setAmount("")
                setContent("")
            }
            switches.showNotice(false)
            setStep(next)
        },
        back: () => setStep(BACK[step]),
        writeAmount: (typed) => setAmount(typed.replaceAll(/\D/g, "").replace(/^0+/, "").slice(0, AMOUNT_DIGITS)),
        writeContent: setContent,
        scan: () => {
            setAmount(String(SCANNED.amount))
            setContent(SCANNED.content)
            setStep("form")
        },
        send: () => {
            if (isReady && !isSending) void send()
        },
        toggleBalance: switches.toggleBalance,
    }
}
