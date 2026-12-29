"use client"

import { useState } from "react"
import type { SepayStateTransfer } from "@/modules/vendor-state"
import type { SepayBook } from "./useSepayBook"

/** The most digits of an amount typed into the bank app. */
const AMOUNT_DIGITS = 12

/** What the sample scan asks for, in VND, and its transfer text. */
const SCANNED_AMOUNT = 150_000
const SCANNED_CONTENT = "DH1003"

/** Where the person stands in the bank app. */
export type BankStep = "home" | "scan" | "form" | "confirm" | "receipt"

const BACK: Readonly<Record<BankStep, BankStep>> = {
    home: "home",
    scan: "home",
    form: "home",
    confirm: "form",
    receipt: "home",
}

/** What was sent, and the newest transfer that stood before it. */
interface Sent {
    readonly amount: number
    readonly content: string
    readonly after: number
}

/** The bank app: the step, what was typed, and the receipt. */
export interface BankApp {
    readonly step: BankStep
    readonly amount: string
    readonly content: string
    /** The transfer that was just made, once SePay shows it. */
    readonly receipt: SepayStateTransfer | undefined
    readonly isReady: boolean
    readonly isSending: boolean
    readonly go: (step: BankStep) => void
    readonly back: () => void
    readonly writeAmount: (typed: string) => void
    readonly writeContent: (typed: string) => void
    readonly scan: () => void
    readonly send: () => void
}

/** What a person does in the bank app; the money goes through `book`. */
export const useBankApp = (book: SepayBook): BankApp => {
    const [step, setStep] = useState<BankStep>("home")
    const [amount, setAmount] = useState("")
    const [content, setContent] = useState("")
    const [sent, setSent] = useState<Sent>()
    const [isSending, setIsSending] = useState(false)
    const whole = Number(amount)
    const isReady = whole > 0 && content.trim() !== "" && book.account !== undefined
    const receipt = book.transfers?.find(
        (each) =>
            sent !== undefined &&
            each.id > sent.after &&
            each.amountIn === sent.amount &&
            each.content === sent.content,
    )
    const send = async (): Promise<void> => {
        const asked = {
            amount: whole,
            content: content.trim(),
            after: Math.max(0, ...(book.transfers ?? []).map((each) => each.id)),
        }
        setIsSending(true)
        const isDone = await book.transfer(asked.amount, asked.content)
        setIsSending(false)
        if (!isDone) return
        setSent(asked)
        setStep("receipt")
    }
    return {
        step,
        amount,
        content,
        receipt,
        isReady,
        isSending,
        go: (next) => {
            if (next === "home") {
                setAmount("")
                setContent("")
            }
            setStep(next)
        },
        back: () => setStep(BACK[step]),
        writeAmount: (typed) => setAmount(typed.replaceAll(/\D/g, "").replace(/^0+/, "").slice(0, AMOUNT_DIGITS)),
        writeContent: setContent,
        scan: () => {
            setAmount(String(SCANNED_AMOUNT))
            setContent(SCANNED_CONTENT)
            setStep("form")
        },
        send: () => {
            if (isReady && !isSending) void send()
        },
    }
}
