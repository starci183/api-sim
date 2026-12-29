import type { TelegramEntity } from "./telegram.contracts"
import { badRequest } from "./telegram-answer.policy"
import { dateTime, utf8Length, type TelegramFormatted, type TelegramMeaning } from "./telegram-entity.policy"

/** A mark that is not closed yet. */
interface OpenMark {
    readonly mark: string
    readonly offset: number
    readonly at: number
    readonly language?: string
}

/** Where the reading stands. */
interface Scan {
    readonly source: string
    readonly open: Array<OpenMark>
    readonly entities: Array<TelegramEntity>
    at: number
    text: string
}

const TYPES: ReadonlyMap<string, string> = new Map([
    ["```", "pre"],
    ["||", "spoiler"],
    ["__", "underline"],
    ["*", "bold"],
    ["_", "italic"],
    ["~", "strikethrough"],
    ["`", "code"],
])
const OLDER_MARKS: ReadonlyArray<string> = ["```", "*", "_", "`", "["]
const LINKS: ReadonlyArray<string> = ["![", "["]
const RESERVED = new Set("_*[]()~`>#+-=|{}.!")
const LAST_ESCAPED = 126
const TIME_LINK = "tg://time?"

const cannotParse = (why: string) => badRequest(`can't parse entities: ${why}`)

const bytesBefore = (scan: Pick<Scan, "source">, at: number): number => utf8Length(scan.source.slice(0, at))

const starts = (scan: Scan, mark: string): boolean => scan.source.startsWith(mark, scan.at)

const add = (scan: Scan, mark: OpenMark, meaning: TelegramMeaning): void => {
    const length = scan.text.length - mark.offset
    if (length > 0) scan.entities.push({ ...meaning, offset: mark.offset, length })
}

const push = (scan: Scan, mark: string, language?: string): void => {
    scan.open.push({ mark, offset: scan.text.length, at: scan.at, ...(language ? { language } : {}) })
}

/** Takes one character as it is. */
const take = (scan: Scan, step = 0): void => {
    scan.text += scan.source.charAt(scan.at + step)
    scan.at += step + 1
}

/** The address of a link and the place behind it. */
interface LinkTarget {
    readonly url: string
    readonly end: number
}

/** The address in the brackets right after the words of a link; null when there is none. */
const addressAt = (source: string, at: number): LinkTarget | null => {
    const found = /^\(((?:\\.|[^\\)])*)\)/.exec(source.slice(at))
    if (!found) return null
    return { url: (found[1] ?? "").replaceAll(/\\(.)/g, "$1"), end: at + found[0].length }
}

/** Closes the words of a link; without an address they are plain words. */
const closeLink = (scan: Scan, mark: OpenMark): void => {
    const address = addressAt(scan.source, scan.at + 1)
    scan.at = address?.end ?? scan.at + 1
    const emoji = /^tg:\/\/emoji\?id=(\d+)$/.exec(address?.url ?? "")?.[1]
    const time = mark.mark === "![" && address?.url.startsWith(TIME_LINK) ? new URL(address.url).searchParams : null
    if (time) add(scan, mark, dateTime(time.get("unix") ?? "", time.get("format") ?? ""))
    else if (mark.mark === "![" && emoji !== undefined)
        add(scan, mark, { type: "custom_emoji", custom_emoji_id: emoji })
    else if (address && address.url !== "") add(scan, mark, { type: "text_link", url: address.url })
}

/** Inside code nothing but its own mark and an escape means anything. */
const readCode = (scan: Scan, mark: OpenMark): void => {
    if (!starts(scan, mark.mark)) {
        take(scan)
        return
    }
    scan.open.pop()
    scan.at += mark.mark.length
    const type = TYPES.get(mark.mark) ?? "code"
    add(scan, mark, mark.language === undefined ? { type } : { type, language: mark.language })
}

/** Opens a mark, or closes it when it is the newest open one. */
const toggle = (scan: Scan, mark: string): void => {
    const last = scan.open.at(-1)
    if (last?.mark === mark) {
        scan.open.pop()
        add(scan, last, { type: TYPES.get(mark) ?? mark })
    } else {
        // the first word right after the mark of a block names its language when a line break follows
        const language =
            mark === "```" ? /^[^\s`]+(?=\n)/.exec(scan.source.slice(scan.at + mark.length))?.[0] : undefined
        push(scan, mark, language)
        scan.at += language?.length ?? 0
        if (mark === "```" && scan.source.charAt(scan.at + mark.length) === "\n") scan.at += 1
    }
    scan.at += mark.length
}

/** Ends a quotation; two bars right before its end fold it. */
const closeQuote = (scan: Scan, isFolded: boolean): void => {
    const last = scan.open.at(-1)
    if (last?.mark !== ">") return
    scan.open.pop()
    add(scan, last, { type: isFolded ? "expandable_blockquote" : "blockquote" })
}

/** Reads what belongs to a quotation; true when something was read. */
const readQuote = (scan: Scan): boolean => {
    const isQuoting = scan.open.some(({ mark }) => mark === ">")
    if (starts(scan, ">") && !isQuoting && (scan.text === "" || scan.text.endsWith("\n"))) {
        push(scan, ">")
        scan.at += 1
        return true
    }
    if (!isQuoting) return false
    if (scan.open.at(-1)?.mark === ">" && /^\|\|(?:\n|$)/.test(scan.source.slice(scan.at))) {
        closeQuote(scan, true)
        scan.at += 2
        return true
    }
    if (!starts(scan, "\n")) return false
    if (scan.source.charAt(scan.at + 1) !== ">") closeQuote(scan, false)
    take(scan)
    if (scan.open.some(({ mark }) => mark === ">")) scan.at += 1
    return true
}

/** Reads one step of MarkdownV2 outside code. */
const readStep = (scan: Scan): void => {
    if (readQuote(scan)) return
    const link = LINKS.find((mark) => starts(scan, mark))
    if (link !== undefined) {
        push(scan, link)
        scan.at += link.length
        return
    }
    const last = scan.open.at(-1)
    if (starts(scan, "]") && last && LINKS.includes(last.mark)) {
        scan.open.pop()
        closeLink(scan, last)
        return
    }
    const mark = [...TYPES.keys()].find((each) => starts(scan, each))
    if (mark !== undefined) {
        toggle(scan, mark)
        return
    }
    const character = scan.source.charAt(scan.at)
    if (RESERVED.has(character))
        throw cannotParse(`Character '${character}' is reserved and must be escaped with the preceding '\\'`)
    take(scan)
}

/** Reads a text with `parse_mode` MarkdownV2. */
export const readMarkdownV2 = (source: string): TelegramFormatted => {
    const scan: Scan = { source, open: [], entities: [], at: 0, text: "" }
    while (scan.at < source.length) {
        const last = scan.open.at(-1)
        const next = source.codePointAt(scan.at + 1) ?? 0
        if (starts(scan, "\\") && next > 0 && next <= LAST_ESCAPED) take(scan, 1)
        else if (last?.mark === "`" || last?.mark === "```") readCode(scan, last)
        else readStep(scan)
    }
    closeQuote(scan, false)
    const left = scan.open.at(-1)
    if (left) {
        const type = (TYPES.get(left.mark) ?? "text link").replace(/^./, (first) => first.toUpperCase())
        throw cannotParse(`Can't find end of ${type} entity at byte offset ${bytesBefore(scan, left.at)}`)
    }
    return { text: scan.text, entities: scan.entities }
}

/** Reads one marked stretch of the older Markdown, which nests nothing. */
const readStretch = (scan: Scan, mark: string): void => {
    const { source } = scan
    const end = source.indexOf(mark === "[" ? "]" : mark, scan.at + mark.length)
    if (end < 0) throw cannotParse(`Can't find end of the entity starting at byte offset ${bytesBefore(scan, scan.at)}`)
    const opened: OpenMark = { mark, offset: scan.text.length, at: scan.at }
    scan.text += source.slice(scan.at + mark.length, end)
    scan.at = end
    if (mark === "[") {
        closeLink(scan, opened)
        return
    }
    add(scan, opened, { type: TYPES.get(mark) ?? mark })
    scan.at += mark.length
}

/** Reads a text with the older `parse_mode` Markdown. */
export const readMarkdown = (source: string): TelegramFormatted => {
    const scan: Scan = { source, open: [], entities: [], at: 0, text: "" }
    while (scan.at < source.length) {
        const mark = OLDER_MARKS.find((each) => starts(scan, each))
        if (starts(scan, "\\") && /[_*`[]/.test(source.charAt(scan.at + 1))) take(scan, 1)
        else if (mark === undefined) take(scan)
        else readStretch(scan, mark)
    }
    return { text: scan.text, entities: scan.entities }
}
