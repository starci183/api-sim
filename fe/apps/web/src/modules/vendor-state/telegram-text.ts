import type { TelegramMark, TelegramPiece } from "@/modules/types"

/** One mark over a part of a text, as Telegram's data holds it: places count UTF-16 units, as a string of this language does. */
export interface TelegramStateEntity {
    readonly type: string
    readonly offset: number
    readonly length: number
    readonly url?: string | undefined
}

const MARKS: Readonly<Record<string, TelegramMark>> = {
    bold: "bold",
    italic: "italic",
    underline: "underline",
    strikethrough: "strike",
    code: "code",
    pre: "code",
    spoiler: "spoiler",
    blockquote: "cite",
    expandable_blockquote: "cite",
}

/** The address when a browser may open it as a page, else null. */
export const pageAddress = (address: string): string | null => {
    const full = /^[\w-]+(\.[\w-]+)+/.test(address) ? `https://${address}` : address
    return /^https?:\/\//i.test(full) && URL.canParse(full) ? full : null
}

/** Where a piece of a text leads: the address written with it, or the one it is. */
const addressOf = (entities: ReadonlyArray<TelegramStateEntity>, text: string): string | null => {
    const link = entities.find(({ type }) => type === "text_link" || type === "url")
    return link === undefined ? null : pageAddress(link.url ?? text)
}

/** Cuts a text where its marks begin and end, so that each piece has one look. */
export const telegramPieces = (
    text: string,
    entities: ReadonlyArray<TelegramStateEntity>,
): ReadonlyArray<TelegramPiece> => {
    const cuts = new Set([0, text.length, ...entities.flatMap(({ offset, length }) => [offset, offset + length])])
    const places = [...cuts].filter((place) => place >= 0 && place <= text.length).toSorted((one, other) => one - other)
    return places.slice(0, -1).map((at, index) => {
        const end = places[index + 1] ?? text.length
        const over = entities.filter(({ offset, length }) => offset <= at && offset + length >= end)
        const piece = text.slice(at, end)
        return {
            at,
            text: piece,
            marks: over.flatMap(({ type }) => MARKS[type] ?? []),
            href: addressOf(over, piece),
            isCommand: over.some(({ type }) => type === "bot_command"),
        }
    })
}
