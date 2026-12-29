const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000
const DATE_TIME_LENGTH = 19

/** A moment as SePay writes it: `yyyy-mm-dd HH:MM:SS` in Vietnam time. */
export const vietnamTime = (iso: string): string =>
    new Date(Date.parse(iso) + VIETNAM_OFFSET_MS).toISOString().slice(0, DATE_TIME_LENGTH).replace("T", " ")

/** An amount as the API writes it, `"250000.00"`; the webhook sends the number itself. */
export const apiAmount = (amount: number): string => amount.toFixed(2)
