/**
 * The words of the catalogue a number is spelled with, in this order: nought to nine, ten, the word after the tens, one and five as
 * they are said after the tens, hundred, the word for an empty ten, thousand, million, thousand million, the currency.
 */
export type SpellWords = ReadonlyArray<string>

/** The word at one place of the list. */
const at = (words: SpellWords, place: number): string => words[place] ?? ""

/** The last two digits of a group, as they are said. */
const tensOf = (words: SpellWords, ten: number, unit: number, hasHigher: boolean): ReadonlyArray<string> => {
    if (ten === 0) {
        if (unit === 0) return []
        return hasHigher ? [at(words, 15), at(words, unit)] : [at(words, unit)]
    }
    const head = ten === 1 ? [at(words, 10)] : [at(words, ten), at(words, 11)]
    if (unit === 0) return head
    if (unit === 5) return [...head, at(words, 13)]
    return [...head, unit === 1 && ten > 1 ? at(words, 12) : at(words, unit)]
}

/** Three digits as they are said; `isFirst` for the group that leads the number. */
const groupOf = (words: SpellWords, value: number, isFirst: boolean): ReadonlyArray<string> => {
    const hundred = Math.floor(value / 100)
    const hasHundred = hundred > 0 || !isFirst
    const head = hasHundred ? [at(words, hundred), at(words, 14)] : []
    return [...head, ...tensOf(words, Math.floor(value / 10) % 10, value % 10, hasHundred)]
}

/** A whole amount of money in words; nothing for nought. */
export const spellOf = (amount: number, words: SpellWords): string => {
    const groups = [1_000_000_000, 1_000_000, 1000, 1].map((scale) =>
        scale === 1_000_000_000 ? Math.floor(amount / scale) : Math.floor(amount / scale) % 1000,
    )
    const scales = [at(words, 18), at(words, 17), at(words, 16), ""]
    const first = groups.findIndex((value) => value > 0)
    if (first < 0) return ""
    const said = groups.flatMap((value, place) =>
        value === 0 ? [] : [...groupOf(words, value, place === first), scales[place] ?? ""],
    )
    const text = [...said, at(words, 19)].filter((word) => word !== "").join(" ")
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}
