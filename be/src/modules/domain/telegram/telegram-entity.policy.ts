import type { TelegramEntity } from "./telegram.contracts"

/** A text without its marks, and what they meant. */
export interface TelegramFormatted {
    /** The words as they are shown. */
    readonly text: string
    /** The formatting. */
    readonly entities: ReadonlyArray<TelegramEntity>
}

/** What a mark means, before its place is known. */
export type TelegramMeaning = Omit<TelegramEntity, "offset" | "length">

/** What Telegram finds in a text by itself, the surest first: a later one never overlaps an earlier one. */
const FOUND: ReadonlyArray<readonly [string, RegExp]> = [
    ["url", /\bhttps?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]}']/gi],
    ["email", /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g],
    ["bot_command", /(?<![\w/@#])\/\w{1,64}(?:@\w{3,32})?(?!\w)/g],
    ["mention", /(?<![\w/@])@\w{4,32}(?!\w)/g],
    ["hashtag", /(?<![\w/@#&])#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]{1,256}/gu],
]
/** Nothing is looked for inside these. */
const CLOSED: ReadonlySet<string> = new Set(["code", "pre", "text_link"])

/** How many bytes a text is in UTF-8: the errors about formatting count in them. */
export const utf8Length = (text: string): number => Buffer.byteLength(text, "utf8")

/** A formatted date: the instant, and the way to write it when one was given. */
export const dateTime = (unix: string, format: string): TelegramMeaning => ({
    type: "date_time",
    unix_time: Number(unix) || 0,
    ...(format === "" ? {} : { date_time_format: format }),
})

const overlaps = (left: TelegramEntity, right: TelegramEntity): boolean =>
    left.offset < right.offset + right.length && right.offset < left.offset + left.length

/** The formatting in the order of the text, the longer first where two start together. */
const inOrder = (entities: ReadonlyArray<TelegramEntity>): ReadonlyArray<TelegramEntity> =>
    entities.toSorted((left, right) => left.offset - right.offset || right.length - left.length)

/** The given formatting with what Telegram finds by itself: addresses, commands, mentions and hashtags. */
export const withFound = ({ text, entities }: TelegramFormatted): TelegramFormatted => {
    const found: Array<TelegramEntity> = []
    const closed = entities.filter(({ type }) => CLOSED.has(type))
    for (const [type, pattern] of FOUND) {
        for (const match of text.matchAll(pattern)) {
            const entity: TelegramEntity = { type, offset: match.index, length: match[0].length }
            if (![...closed, ...found].some((other) => overlaps(other, entity))) found.push(entity)
        }
    }
    return { text, entities: inOrder([...entities, ...found]) }
}

/** The text without blanks at its ends, and the formatting moved with it. */
export const trimmed = ({ text, entities }: TelegramFormatted): TelegramFormatted => {
    const cut = text.length - text.trimStart().length
    const kept = text.trim()
    return {
        text: kept,
        entities: entities.flatMap((entity) => {
            const start = Math.max(0, entity.offset - cut)
            const end = Math.min(kept.length, entity.offset + entity.length - cut)
            return end > start ? [{ ...entity, offset: start, length: end - start }] : []
        }),
    }
}

/** The words an entity covers. */
export const entityText = (text: string, { offset, length }: TelegramEntity): string =>
    text.slice(offset, offset + length)
