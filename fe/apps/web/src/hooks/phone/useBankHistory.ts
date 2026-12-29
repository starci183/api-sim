"use client"

import { useFormatter, useTranslations } from "next-intl"
import { bankMoneyOf } from "@/modules/banks"
import type { BankLine, BankSent } from "@/modules/types"
import type { BankApp } from "./useBankApp"

/** The transfers written out the way the bank writes them. */
export interface BankHistory {
    readonly receipt: BankLine | undefined
    /** The newest first. */
    readonly history: ReadonlyArray<BankLine>
    readonly detail: BankLine | undefined
}

/** Writes the person's transfers for the bank they use; `when` says a time the way the list says it. */
export const useBankHistory = (app: BankApp, when: (at: string) => string, now: string): BankHistory => {
    const t = useTranslations("phones.bank")
    const format = useFormatter()
    const { theme } = app
    const dayOf = (at: string): string =>
        format.dateTime(new Date(at), { day: "2-digit", month: "2-digit", year: "numeric" })
    const isLedger = theme.flow.history === "account"
    const clockOf = (at: string): string =>
        format.dateTime(new Date(at), { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    // what was left once a transfer had gone: the money at the start, less it and every one before it
    const afterOf = (sent: BankSent): string => {
        const since = app.sent.slice(app.sent.findIndex((each) => each.code === sent.code))
        return bankMoneyOf(
            theme,
            since.reduce((left, each) => left - each.amount, app.opening),
        )
    }
    const lineOf = (sent: BankSent): BankLine => ({
        ...sent,
        clock: clockOf(sent.at),
        after: afterOf(sent),
        title: theme.id === "momo" ? t("sentTo", { holder: sent.holder, bank: sent.bank }) : sent.holder,
        isIn: false,
        amount: isLedger ? `- ${bankMoneyOf(theme, sent.amount)}` : bankMoneyOf(theme, -sent.amount),
        time: when(sent.at),
        date: dayOf(sent.at),
    })
    // the wallet's list also says where the money it started with came from
    const opening: ReadonlyArray<BankLine> =
        (theme.id === "momo" || isLedger) && (app.step === "history" || app.step === "detail")
            ? [
                  {
                      code: "SIM0000000000",
                      title: t("receivedFrom"),
                      isIn: true,
                      holder: "",
                      bank: "",
                      number: "",
                      content: t("opening"),
                      amount: isLedger ? `+ ${bankMoneyOf(theme, app.opening)}` : `+${bankMoneyOf(theme, app.opening)}`,
                      time: "",
                      clock: "",
                      after: bankMoneyOf(theme, app.opening),
                      date: dayOf(app.sent.at(-1)?.at ?? now),
                  },
              ]
            : []
    const all = [...app.sent.map((sent) => lineOf(sent)), ...opening]
    const shown = app.tab === "all" || !isLedger ? all : all.filter((line) => line.isIn === (app.tab === "in"))
    return {
        receipt: app.receipt === undefined ? undefined : lineOf(app.receipt),
        history: shown,
        detail: all.find((line) => line.code === app.line),
    }
}
