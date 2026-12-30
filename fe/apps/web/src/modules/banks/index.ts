import { VIETCOMBANK } from "./vietcombank"
import { VIETINBANK } from "./vietinbank"
import { MOMO } from "./momo"
import { CAKE } from "./cake"
import { MBBANK } from "./mbbank"
import { TECHCOMBANK } from "./techcombank"
import { TPBANK } from "./tpbank"
import { VPBANK } from "./vpbank"
import { ACB } from "./acb"
import { BIDV } from "./bidv"
import type { BankId, BankTheme } from "@/modules/types"

export { spellOf } from "./spell"
export { bankKeyOf, DIRECTORY, logoOf, logoOfName, plainOf } from "./directory"
export { daysOf } from "./days"

/** Every bank app, the best documented first. */
export const BANKS: ReadonlyArray<BankTheme> = [
    VIETCOMBANK,
    VIETINBANK,
    MOMO,
    CAKE,
    MBBANK,
    TECHCOMBANK,
    TPBANK,
    VPBANK,
    ACB,
    BIDV,
]

/** The theme of a bank; the first one for a name nobody knows. */
export const bankThemeOf = (id: BankId | string | undefined): BankTheme =>
    BANKS.find((each) => each.id === id) ?? VIETCOMBANK

/** Digits with the thousands parted. */
export const groupedOf = (digits: string, group: string): string =>
    [...digits].map((digit, at) => (at > 0 && (digits.length - at) % 3 === 0 ? `${group}${digit}` : digit)).join("")

/** An amount written the way a bank app writes it. */
export const bankMoneyOf = (theme: BankTheme, amount: number): string => {
    const digits = groupedOf(String(Math.trunc(Math.abs(amount))), theme.money.group)
    return `${amount < 0 ? "-" : ""}${theme.money.before}${digits}${theme.money.after}`
}
