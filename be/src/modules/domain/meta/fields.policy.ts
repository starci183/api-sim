import { badParameter } from "./errors.policy"
import type { FieldSelection, Selection } from "./graph.contracts"

const MAX_LENGTH = 4000
const MAX_DEPTH = 8
/** One run of name characters; sticky and without nesting, so it reads in linear time. */
const WORD = /\w*/y

interface Cursor {
    readonly text: string
    at: number
}

const refuse = (cursor: Cursor): never => {
    throw badParameter(`Syntax error in "fields" at position ${cursor.at}.`)
}

const skipSpace = (cursor: Cursor): void => {
    while (cursor.text[cursor.at] === " ") cursor.at += 1
}

const take = (cursor: Cursor, char: string): boolean => {
    skipSpace(cursor)
    if (cursor.text[cursor.at] !== char) return false
    cursor.at += 1
    return true
}

const word = (cursor: Cursor): string => {
    skipSpace(cursor)
    WORD.lastIndex = cursor.at
    const found = WORD.exec(cursor.text)?.[0] ?? ""
    if (found === "") return refuse(cursor)
    cursor.at += found.length
    return found
}

/** The text up to the closing bracket of a modifier; brackets do not nest there. */
const argument = (cursor: Cursor): string => {
    if (!take(cursor, "(")) return refuse(cursor)
    const end = cursor.text.indexOf(")", cursor.at)
    if (end < 0) return refuse(cursor)
    const found = cursor.text.slice(cursor.at, end).trim()
    cursor.at = end + 1
    return found
}

const fieldOf = (cursor: Cursor, depth: number): FieldSelection => {
    const name = word(cursor)
    const modifiers: Record<string, string> = {}
    while (take(cursor, ".")) {
        const modifier = word(cursor)
        modifiers[modifier] = argument(cursor)
    }
    let children: Selection | null = null
    if (take(cursor, "{")) {
        if (depth >= MAX_DEPTH) return refuse(cursor)
        children = listOf(cursor, depth + 1)
        if (!take(cursor, "}")) return refuse(cursor)
    }
    return { name, alias: modifiers.as ?? name, modifiers, children }
}

const listOf = (cursor: Cursor, depth: number): Selection => {
    const found = [fieldOf(cursor, depth)]
    while (take(cursor, ",")) found.push(fieldOf(cursor, depth))
    return found
}

/** Reads a `fields` value such as `id,comments.limit(5){message,from}`; null when there is none. */
export const parseFields = (text: string | null): Selection | null => {
    if (text === null || text.trim() === "") return null
    if (text.length > MAX_LENGTH) throw badParameter('"fields" is too long.')
    const cursor: Cursor = { text, at: 0 }
    const found = listOf(cursor, 1)
    skipSpace(cursor)
    return cursor.at === text.length ? found : refuse(cursor)
}
