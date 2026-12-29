import type { TelegramEntity } from "./telegram.contracts"
import { badRequest } from "./telegram-answer.policy"
import { dateTime, utf8Length, type TelegramFormatted, type TelegramMeaning } from "./telegram-entity.policy"

/** A tag that is not closed yet. A tag without a meaning only has to be closed. */
interface OpenTag {
    readonly name: string
    readonly offset: number
    meaning: TelegramMeaning | null
}

/** A tag, a character by its name or number, plain words, or a lone sign. */
const PIECE = /<[^<>]*>|&[#\w]{1,10};|[^<&]+|[<&]/g
const NAMED: ReadonlyMap<string, string> = new Map([
    ["lt", "<"],
    ["gt", ">"],
    ["amp", "&"],
    ["quot", '"'],
])
const SIMPLE: ReadonlyMap<string, string> = new Map([
    ["b", "bold"],
    ["strong", "bold"],
    ["i", "italic"],
    ["em", "italic"],
    ["u", "underline"],
    ["ins", "underline"],
    ["s", "strikethrough"],
    ["strike", "strikethrough"],
    ["del", "strikethrough"],
    ["tg-spoiler", "spoiler"],
    ["code", "code"],
    ["pre", "pre"],
])
const CODE_POINT_MAX = 0x10_ff_ff

const cannotParse = (why: string) => badRequest(`can't parse entities: ${why}`)

const attribute = (attributes: string, name: string): string => {
    const found = new RegExp(String.raw`\b${name}\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))`, "i").exec(attributes)
    return (found?.[1] ?? found?.[2] ?? found?.[3] ?? "").replaceAll("&amp;", "&")
}

/** The character of `&lt;` or `&#33;`; an unknown name stays as it was written. */
const character = (piece: string): string => {
    const name = piece.slice(1, -1).toLowerCase()
    const named = NAMED.get(name)
    if (named !== undefined) return named
    if (!/^#(?:x[0-9a-f]+|\d+)$/.test(name)) return piece
    const code = Number(name.slice(1).replace(/^x/, "0x"))
    return code > 0 && code <= CODE_POINT_MAX ? String.fromCodePoint(code) : ""
}

/** What an opening tag means; null for one that is allowed and says nothing, such as a link without an address. */
const meaningOf = (name: string, attributes: string, at: number): TelegramMeaning | null => {
    const simple = SIMPLE.get(name)
    if (simple !== undefined) return { type: simple }
    if (name === "blockquote") {
        return { type: /\bexpandable\b/i.test(attributes) ? "expandable_blockquote" : "blockquote" }
    }
    if (name === "a") {
        const url = attribute(attributes, "href")
        return url === "" ? null : { type: "text_link", url }
    }
    if (name === "tg-emoji") return { type: "custom_emoji", custom_emoji_id: attribute(attributes, "emoji-id") }
    if (name === "tg-time") return dateTime(attribute(attributes, "unix"), attribute(attributes, "format"))
    if (name !== "span") throw cannotParse(`Unsupported start tag "${name}" at byte offset ${at}`)
    if (attribute(attributes, "class") !== "tg-spoiler")
        throw cannotParse(`Tag "span" must have class "tg-spoiler" at byte offset ${at}`)
    return { type: "spoiler" }
}

/** Where the reading stands. */
interface Scan {
    readonly open: Array<OpenTag>
    readonly entities: Array<TelegramEntity>
    text: string
}

/** Closes the newest open tag, which must be the one named. */
const close = ({ open, entities, text }: Scan, name: string, at: number): void => {
    const last = open.pop()
    if (!last) throw cannotParse(`Unexpected end tag at byte offset ${at}`)
    if (last.name !== name)
        throw cannotParse(`Unmatched end tag at byte offset ${at}, expected "</${last.name}>", found "</${name}>"`)
    const length = text.length - last.offset
    if (last.meaning !== null && length > 0) entities.push({ ...last.meaning, offset: last.offset, length })
}

const openTag = ({ open, text }: Scan, tag: string, at: number): void => {
    const name = /^[^\s/]*/.exec(tag)?.[0].toLowerCase() ?? ""
    const attributes = tag.slice(name.length)
    const parent = open.at(-1)
    const language = name === "code" ? /^language-(.+)$/.exec(attribute(attributes, "class"))?.[1] : undefined
    // the language of a block of code stands on a tag of its own inside it
    const isOfBlock = language !== undefined && parent?.name === "pre" && parent.offset === text.length
    if (isOfBlock) parent.meaning = { type: "pre", language }
    open.push({ name, offset: text.length, meaning: isOfBlock ? null : meaningOf(name, attributes, at) })
}

/** Reads a text with `parse_mode` HTML: the text without its tags, and what they meant. */
export const readHtml = (source: string): TelegramFormatted => {
    const scan: Scan = { open: [], entities: [], text: "" }
    for (const { 0: piece, index } of source.matchAll(PIECE)) {
        const at = utf8Length(source.slice(0, index))
        if (piece === "<") throw cannotParse(`Unclosed start tag at byte offset ${at}`)
        if (piece.startsWith("</")) close(scan, piece.slice(2, -1).trim().toLowerCase(), at)
        else if (piece.startsWith("<")) openTag(scan, piece.slice(1, -1), at)
        else scan.text += piece.startsWith("&") && piece.length > 1 ? character(piece) : piece
    }
    const left = scan.open.at(-1)
    if (left) throw cannotParse(`Can't find end tag corresponding to start tag "${left.name}"`)
    return { text: scan.text, entities: scan.entities }
}
