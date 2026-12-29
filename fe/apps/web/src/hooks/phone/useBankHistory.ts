"use client"

import { useTranslations } from "next-intl"
import { bankMoneyOf } from "@/modules/banks"
import type { BankLine, BankSent } from "@/modules/types"
import type { BankApp } from "./useBankApp"

/** The transfers written out the way the bank writes them. */
export interface BankHistory {
    readonly receipt: BankLine | undefined
    /** The newest first. */
    readonly history: ReadonlyArray<BankLine>
}

/** Writes the person's transfers for the bank they use; `when` says a time the way the list says it. */
export const useBankHistory = (app: BankApp, when: (at: string) => string): BankHistory => {
    const t = useTranslations("phones.bank")
    const { theme } = app
    const lineOf = (sent: BankSent): BankLine => ({
        ...sent,
        title: theme.id === "momo" ? t("sentTo", { holder: sent.holder, bank: sent.bank }) : sent.holder,
        isIn: false,
        amount: bankMoneyOf(theme, -sent.amount),
        time: when(sent.at),
    })
    // the wallet's list also says where the money it started with came from
    const opening: ReadonlyArray<BankLine> =
        theme.id === "momo" && app.step === "history"
            ? [
                  {
                      code: "SIM0000000000",
                      title: t("receivedFrom"),
                      isIn: true,
                      holder: "",
                      bank: "",
                      number: "",
                      content: t("opening"),
                      amount: `+${bankMoneyOf(theme, app.opening)}`,
                      time: "",
                  },
              ]
            : []
    return {
        receipt: app.receipt === undefined ? undefined : lineOf(app.receipt),
        history: [...app.sent.map((sent) => lineOf(sent)), ...opening],
    }
}
