/**
 * A whole amount with commas between the thousands, as the shop apps played here write it whatever the page's
 * language is.
 */
export const amountDigits = (value: string | number): string => {
    const text = String(Math.round(Number(value)))
    const head = text.length % 3 || 3
    return [text.slice(0, head), ...(text.slice(head).match(/\d{3}/g) ?? [])].join(",")
}
