/** What a customer copies into a transfer. */
export interface ToldPayment {
    /** Whole dong. */
    readonly amount: number
    /** The text of the transfer: the order code. */
    readonly content: string
}

const ORDER_CODE = /\b[A-Z]{2,6}\d{2,}\b/
// 350.000 or 1,250,000, and not a part of a phone number with dots in it
const GROUPED = /(?<![\d.,])\d{1,3}(?:[.,]\d{3})+(?![\d.,]*\d)/g
// 350k, as people write it
const THOUSANDS = /(?<![\d.,])(\d{1,5})k\b/gi

/**
 * The payment a customer reads in what the app wrote: its order code, and the largest amount in it, which is the total. What
 * the words do not say is taken from `otherwise`.
 */
export const toldPayment = (words: string, otherwise: ToldPayment): ToldPayment => {
    const amounts = [
        ...[...words.matchAll(GROUPED)].map(([text]) => Number(text.replaceAll(/[.,]/g, ""))),
        ...[...words.matchAll(THOUSANDS)].map(([, digits]) => Number(digits) * 1000),
    ]
    return {
        amount: amounts.length === 0 ? otherwise.amount : Math.max(...amounts),
        content: ORDER_CODE.exec(words)?.[0] ?? otherwise.content,
    }
}
