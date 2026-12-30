/** An instant as Sapo writes it, without milliseconds. */
export const instantOf = (date: Date): string => date.toISOString().replace(/\.\d{3}Z$/, "Z")

/** Whole VND as the text with two decimals the examples use. */
export const moneyOf = (amount: number): string => `${amount}.00`

/** The amount a money text holds. */
export const amountOf: (money: string) => number = Number

// `2026-12-31 03:00` is how the examples write a time; without a zone it is taken as UTC.
const PLAIN = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2})?))?$/

/** The moment of a filter value in milliseconds, or NaN. */
export const momentOf = (text: string): number => {
    const plain = PLAIN.exec(text)
    return Date.parse(plain ? `${plain[1]}T${plain[2] ?? "00:00"}Z` : text)
}
