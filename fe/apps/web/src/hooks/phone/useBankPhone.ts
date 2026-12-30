"use client"

import { useFormatter, useTranslations } from "next-intl"
import { bankMoneyOf, daysOf, groupedOf, logoOfName, spellOf } from "@/modules/banks"
import { staticsUrl } from "@/modules/config"
import { qrCellsOf, vietQrOf } from "@/modules/qr"
import type { BankActions, BankListedPayee, BankPayee, BankPhoneView } from "@/modules/types"
import { SCANNED } from "./phone.shared"
import { useBankActions } from "./useBankActions"
import { useBankApp } from "./useBankApp"
import { useBankDirectory } from "./useBankDirectory"
import { useBankHistory } from "./useBankHistory"
import { useBankTitle } from "./useBankTitle"
import { useBankOwnedWords } from "./useBankOwnedWords"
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

/** A receiver with the mark of their bank. */
const listed = (each: BankPayee): BankListedPayee => ({ ...each, logo: logoOfName(each.bank) })

/** The customer's bank app, live: a transfer made here is one SePay sees. Nothing while the simulator does not answer. */
export const useBankPhone = (): BankPhoneModel | undefined => {
    const t = useTranslations("phones.bank")
    const format = useFormatter()
    const book = useSepayBook()
    const app = useBankApp(book)
    const { theme } = app
    const words = useBankOwnedWords(theme)
    const title = useBankTitle(theme, app.step)
    const { history, receipt, detail } = useBankHistory(app, book.when, book.instant())
    const { directory, picked } = useBankDirectory(app)
    const payee = app.payee === undefined ? undefined : listed(app.payee)
    const own = numberOf(book.personId)
    const on = useBankActions(book, app)
    if (book.isDown) return undefined
    // the camera looks at the shop's own code, whatever the order holds
    const shown = book.account
    const cells = shown === undefined ? [] : qrCellsOf(vietQrOf({ bank: shown.bank, number: shown.number, ...SCANNED }))
    return {
        props: {
            screen: { label: t("label"), clock: book.clock, battery: BATTERY },
            stage: book.transfers === undefined ? "loading" : app.step,
            theme,
            statics: staticsUrl(),
            words,
            title,
            person: book.person,
            payees: book.shop === undefined ? [] : book.shop.bankAccounts.map((each) => listed(each)),
            payee,
            balance: bankMoneyOf(theme, app.balance),
            isBalanceShown: app.isBalanceShown,
            ownNumber: own,
            maskedNumber: `\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 ${own.slice(-4)}`,
            spelled: spellOf(Number(app.amount), t("spell").split(",")),
            directory,
            picked,
            search: app.search,
            typed: app.typed,
            sheet: app.sheet,
            isPadUp: app.isPadUp,
            tab: app.tab,
            detail,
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
            days: daysOf(history),
            tabs: [
                ["all", words.tabAll],
                ["in", words.tabIn],
                ["out", words.tabOut],
            ],
            today: format.dateTime(new Date(book.instant()), {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23",
            }),
        },
        on,
    }
}
