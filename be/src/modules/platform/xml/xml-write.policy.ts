import type { XmlNode } from "./xml.contracts"

const DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>\n'
const INDENT = "  "

const NAMED: Readonly<Record<string, string>> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "\t": "&#9;",
    "\n": "&#10;",
    "\r": "&#13;",
}

/** The control characters XML 1.0 does take: tab, line feed and carriage return. */
const CONTROLS: ReadonlySet<number> = new Set([9, 10, 13])
const FIRST_PRINTABLE = 32
const SURROGATES_FROM = 0xd800
const SURROGATES_TO = 0xdfff
const NOT_A_CHARACTER = 0xfffe

/** Whether XML 1.0 can hold a character at all, not even as a reference. */
const isHeld = (char: string): boolean => {
    const code = char.codePointAt(0) ?? 0
    if (code < FIRST_PRINTABLE) return CONTROLS.has(code)
    if (code >= SURROGATES_FROM && code <= SURROGATES_TO) return false
    return code !== NOT_A_CHARACTER && code !== NOT_A_CHARACTER + 1
}

const escape = (value: string, pattern: RegExp): string =>
    Array.from(value)
        .filter((char) => isHeld(char))
        .join("")
        .replaceAll(pattern, (char) => NAMED[char] ?? char)

const attributesOf = ({ attributes = {} }: XmlNode): string =>
    Object.entries(attributes)
        .flatMap(([name, value]) =>
            value === undefined ? [] : [` ${name}="${escape(String(value), /[&<>"\t\n\r]/g)}"`],
        )
        .join("")

const write = (node: XmlNode, depth: number): string => {
    const pad = INDENT.repeat(depth)
    const open = `${pad}<${node.name}${attributesOf(node)}`
    const text = escape(String(node.text ?? ""), /[&<>\r]/g)
    const children = (node.children ?? []).filter((child) => child !== undefined)
    if (children.length === 0) return text === "" ? `${open}/>` : `${open}>${text}</${node.name}>`
    const inside = children.map((child) => write(child, depth + 1)).join("\n")
    return `${open}>${text}\n${inside}\n${pad}</${node.name}>`
}

/** A UTF-8 document with its declaration. Names come from the code; values may come from anywhere and are escaped. */
export const writeXml = (root: XmlNode): string => `${DECLARATION}${write(root, 0)}\n`
