import type { XmlElement, XmlLimits, XmlRead, XmlRefusal } from "./xml.contracts"

const DEFAULT_LIMITS: Required<XmlLimits> = { maxBytes: 1_048_576, maxDepth: 32, maxElements: 20_000 }

/** An element while it is being read. */
interface Open {
    readonly name: string
    readonly attributes: Record<string, string>
    readonly children: Array<XmlElement>
    text: string
}

/** Where the reader stands. */
interface Cursor {
    readonly source: string
    at: number
    elements: number
    readonly open: Array<Open>
    root: XmlElement | null
}

/** Why a step stops the reading, or null when it goes on. */
type Step = XmlRefusal | null

const NAME = String.raw`[A-Za-z_:\u00C0-\uFFFD][\w.:\-\u00B7\u00C0-\uFFFD]*`
const START = new RegExp(`<(${NAME})`, "y")
const ATTRIBUTE = new RegExp(String.raw`\s+(${NAME})\s*=\s*(?:"([^<"]*)"|'([^<']*)')`, "y")
const START_END = /\s*(\/?)>/y
const END = new RegExp(String.raw`</(${NAME})\s*>`, "y")
const REFERENCE = /&(?:(amp|lt|gt|quot|apos)|#(\d{1,7})|#x([\dA-Fa-f]{1,6}));|&/g
const ENTITIES: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }
const MAX_CODE_POINT = 0x10ffff

/** The text with the five named and the numbered references resolved; null for any other one. */
const resolve = (raw: string): string | null => {
    let isKnown = true
    const text = raw.replaceAll(REFERENCE, (_, name?: string, decimal?: string, hex?: string) => {
        if (name !== undefined) return ENTITIES[name] ?? ""
        const code = decimal === undefined ? Number.parseInt(hex ?? "", 16) : Number(decimal)
        if (code > 0 && code <= MAX_CODE_POINT) return String.fromCodePoint(code)
        isKnown = false
        return ""
    })
    return isKnown ? text : null
}

const matchAt = (pattern: RegExp, cursor: Cursor): RegExpExecArray | null => {
    pattern.lastIndex = cursor.at
    const found = pattern.exec(cursor.source)
    if (found) cursor.at = pattern.lastIndex
    return found
}

/** Text between tags; outside the root only blanks may stand. */
const addText = (cursor: Cursor, text: string): Step => {
    const parent = cursor.open.at(-1)
    if (!parent) return text.trim() === "" ? null : "malformed"
    parent.text += text
    return null
}

const attach = (cursor: Cursor, { name, attributes, children, text }: Open): Step => {
    const element: XmlElement = { name, attributes, children, text: children.length === 0 ? text : text.trim() }
    const parent = cursor.open.at(-1)
    if (parent) parent.children.push(element)
    else if (cursor.root === null) cursor.root = element
    else return "malformed"
    return null
}

const attributesAt = (cursor: Cursor): Record<string, string> | null => {
    const read = new Map<string, string>()
    let found = matchAt(ATTRIBUTE, cursor)
    while (found) {
        const [, name = "", double, single] = found
        const value = resolve(double ?? single ?? "")
        if (value === null || read.has(name)) return null
        read.set(name, value)
        found = matchAt(ATTRIBUTE, cursor)
    }
    return Object.fromEntries(read)
}

const startTag = (cursor: Cursor, limits: Required<XmlLimits>): Step => {
    const name = matchAt(START, cursor)?.[1]
    if (name === undefined) return "malformed"
    const attributes = attributesAt(cursor)
    const end = matchAt(START_END, cursor)
    if (attributes === null || end === null || (cursor.root !== null && cursor.open.length === 0)) return "malformed"
    cursor.elements += 1
    if (cursor.elements > limits.maxElements) return "too-many"
    if (cursor.open.length >= limits.maxDepth) return "too-deep"
    const element: Open = { name, attributes, children: [], text: "" }
    if (end[1] === "/") return attach(cursor, element)
    cursor.open.push(element)
    return null
}

const endTag = (cursor: Cursor): Step => {
    const name = matchAt(END, cursor)?.[1]
    const element = cursor.open.pop()
    if (!element || element.name !== name) return "malformed"
    return attach(cursor, element)
}

/** Moves past a part that ends with `closing`; its inside, or null when it never ends. */
const skipTo = (cursor: Cursor, opening: string, closing: string): string | null => {
    const from = cursor.at + opening.length
    const end = cursor.source.indexOf(closing, from)
    if (end < 0) return null
    cursor.at = end + closing.length
    return cursor.source.slice(from, end)
}

/** One part that starts with `<`. */
const markup = (cursor: Cursor, limits: Required<XmlLimits>): Step => {
    const { source, at } = cursor
    if (source.startsWith("<!--", at)) return skipTo(cursor, "<!--", "-->") === null ? "malformed" : null
    if (source.startsWith("<?", at)) return skipTo(cursor, "<?", "?>") === null ? "malformed" : null
    if (source.startsWith("<![CDATA[", at)) {
        const inside = skipTo(cursor, "<![CDATA[", "]]>")
        return inside === null || cursor.open.length === 0 ? "malformed" : addText(cursor, inside)
    }
    // A DOCTYPE is where entities of a document's own, and those that name a file or an address, are declared.
    if (source.startsWith("<!", at)) return "doctype"
    return source.startsWith("</", at) ? endTag(cursor) : startTag(cursor, limits)
}

const characters = (cursor: Cursor): Step => {
    const next = cursor.source.indexOf("<", cursor.at)
    const end = next < 0 ? cursor.source.length : next
    const text = resolve(cursor.source.slice(cursor.at, end))
    cursor.at = end
    return text === null ? "malformed" : addText(cursor, text)
}

const parse = (source: string, limits: Required<XmlLimits>): XmlRead => {
    const cursor: Cursor = { source, at: 0, elements: 0, open: [], root: null }
    while (cursor.at < source.length) {
        const stopped = source.startsWith("<", cursor.at) ? markup(cursor, limits) : characters(cursor)
        if (stopped !== null) return { ok: false, reason: stopped }
    }
    if (cursor.root === null || cursor.open.length > 0) return { ok: false, reason: "malformed" }
    return { ok: true, root: cursor.root }
}

/**
 * Reads a UTF-8 document from outside. No entity is ever declared, loaded or expanded beyond the five of XML and the
 * numbered characters; the size, the depth and the number of elements are bounded.
 */
export const readXml = (document: Buffer, limits?: XmlLimits): XmlRead => {
    const bounds = { ...DEFAULT_LIMITS, ...limits }
    if (document.length > bounds.maxBytes) return { ok: false, reason: "too-large" }
    const source = document.toString("utf8")
    return parse(source.startsWith("\uFEFF") ? source.slice(1) : source, bounds)
}
