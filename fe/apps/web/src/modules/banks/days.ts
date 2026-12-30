import type { BankDay, BankLine } from "@/modules/types"

/** The lines of a history under the day each was made, in the order the list has them. */
export const daysOf = (lines: ReadonlyArray<BankLine>): ReadonlyArray<BankDay> =>
    [...new Set(lines.map((line) => line.date))].map((date) => ({
        date,
        lines: lines.filter((line) => line.date === date),
    }))
