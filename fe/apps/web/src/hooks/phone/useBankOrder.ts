"use client"

import { useState } from "react"
import type { BankSheetKind, BankTab } from "@/modules/types"

/** The most digits of an amount or of an account number. */
const DIGITS = 16

/** What a person has put into the order and opened over it. */
export interface BankOrder {
    /** The amount as typed, digits only. */
    readonly amount: string
    readonly content: string
    /** The code of the bank picked from the list. */
    readonly bankCode: string
    /** The receiver's number as typed. */
    readonly typed: string
    readonly search: string
    readonly sheet: BankSheetKind | undefined
    readonly isPadUp: boolean
    readonly tab: BankTab
    /** The transfer opened from the history. */
    readonly line: string
    readonly writeAmount: (typed: string) => void
    readonly writeContent: (typed: string) => void
    readonly pickBank: (code: string) => void
    readonly writeNumber: (typed: string) => void
    readonly writeSearch: (typed: string) => void
    readonly openSheet: (sheet: BankSheetKind | undefined) => void
    readonly showPad: (isUp: boolean) => void
    readonly pressKey: (key: string) => void
    readonly chooseTab: (tab: BankTab) => void
    readonly openLine: (code: string) => void
    /** Empties the order. */
    readonly clear: () => void
}

const digitsOf = (typed: string): string => typed.replaceAll(/\D/g, "").slice(0, DIGITS)

/** Holds the order of the bank app as it is filled. */
export const useBankOrder = (): BankOrder => {
    const [fields, setFields] = useState({ amount: "", content: "", bankCode: "", typed: "", search: "" })
    const [sheet, setSheet] = useState<BankSheetKind>()
    const [isPadUp, setIsPadUp] = useState(false)
    const [tab, setTab] = useState<BankTab>("all")
    const [line, setLine] = useState("")
    const put = (part: Partial<typeof fields>): void => setFields((kept) => ({ ...kept, ...part }))
    const writeAmount = (typed: string): void => put({ amount: digitsOf(typed).replace(/^0+/, "") })
    return {
        ...fields,
        sheet,
        isPadUp,
        tab,
        line,
        writeAmount,
        writeContent: (content) => put({ content }),
        pickBank: (bankCode) => {
            put({ bankCode, search: "" })
            setSheet(undefined)
        },
        writeNumber: (typed) => put({ typed: digitsOf(typed) }),
        writeSearch: (search) => put({ search }),
        openSheet: (next) => {
            setIsPadUp(false)
            setSheet(next)
        },
        showPad: setIsPadUp,
        pressKey: (key) => writeAmount(key === "delete" ? fields.amount.slice(0, -1) : `${fields.amount}${key}`),
        chooseTab: setTab,
        openLine: setLine,
        clear: () => {
            put({ amount: "", content: "", bankCode: "", typed: "", search: "" })
            setSheet(undefined)
            setIsPadUp(false)
        },
    }
}
