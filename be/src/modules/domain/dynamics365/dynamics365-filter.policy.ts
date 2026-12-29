import type { DynamicsRow, DynamicsValue } from "./dynamics365.contracts"
import { badRequest, DYNAMICS_CODE, notSimulated } from "./dynamics365-answer.policy"
import { isColumnLeftOut, type DynamicsColumnType, type DynamicsTableInfo } from "./dynamics365-table.policy"
import { GUID, typeOf, valueOf } from "./dynamics365-value.policy"

/** Whether one record passes the `$filter`. */
export type DynamicsPredicate = (row: DynamicsRow) => boolean

type Comparator = "eq" | "ne" | "gt" | "ge" | "lt" | "le"

type TextFunction = "contains" | "startswith" | "endswith"

const isComparator = (word: string): word is Comparator => COMPARATORS.has(word)

const isTextFunction = (word: string): word is TextFunction => FUNCTIONS.has(word)

const asValue = (value: DynamicsValue): DynamicsValue => value

interface Token {
    readonly text: string
    /** True for a quoted literal, whose `text` is what stands between the quotes. */
    readonly quoted: boolean
}

/** The place reached while the tokens of one filter are read. */
interface Cursor {
    readonly table: DynamicsTableInfo
    readonly tokens: ReadonlyArray<Token>
    at: number
    conditions: number
}

const MAX_CONDITIONS = 500
const MAX_DEPTH = 50
const TOKEN = /\s*(?:'((?:[^']|'')*)'|([(),])|([^\s(),']+))/y
const NUMBER = /^-?\d+(?:\.\d+)?$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/
const COMPARATORS: ReadonlySet<string> = new Set(["eq", "ne", "gt", "ge", "lt", "le"])
const ARITHMETIC: ReadonlySet<string> = new Set(["add", "sub", "mul", "div", "divby", "mod", "has", "in"])
const FUNCTIONS: ReadonlySet<string> = new Set(["contains", "startswith", "endswith"])
const WILDCARD = /[%_[\]]/

const syntax = (detail: string) => badRequest(`Syntax error in the $filter: ${detail}.`)

const tokensOf = (source: string): Array<Token> => {
    const tokens: Array<Token> = []
    const text = source.trimEnd()
    let at = 0
    while (at < text.length) {
        TOKEN.lastIndex = at
        const found = TOKEN.exec(text)
        if (!found) throw syntax("a text literal is not closed")
        const [, quoted, mark, word] = found
        tokens.push(
            quoted === undefined
                ? { text: mark ?? word ?? "", quoted: false }
                : { text: quoted.replaceAll("''", "'"), quoted: true },
        )
        at = TOKEN.lastIndex
    }
    return tokens
}

/** Refuses what Dataverse takes and the simulator does not, before anything is read as a condition. */
const refuseLeftOut = (tokens: ReadonlyArray<Token>): void => {
    for (const { text, quoted } of tokens) {
        if (quoted) continue
        if (text.includes("Microsoft.Dynamics.CRM.")) throw notSimulated("the Microsoft.Dynamics.CRM query functions")
        if (/\/(?:any|all)$/.test(text)) throw notSimulated("the lambda operators any and all")
        if (text.startsWith("@")) throw notSimulated("parameter aliases")
        if (text.includes("/")) throw notSimulated("filtering on a column of a related record")
    }
}

const next = (cursor: Cursor): Token => {
    const token = cursor.tokens[cursor.at]
    if (!token) throw syntax("it ends too early")
    cursor.at += 1
    return token
}

/** Takes the next token when it is this unquoted word or mark. */
const take = (cursor: Cursor, word: string): boolean => {
    const token = cursor.tokens[cursor.at]
    if (!token || token.quoted || token.text !== word) return false
    cursor.at += 1
    return true
}

const demand = (cursor: Cursor, mark: string): void => {
    if (!take(cursor, mark)) throw syntax(`"${mark}" is missing`)
}

const columnOf = (cursor: Cursor, token: Token): DynamicsColumnType => {
    const type = token.quoted ? null : typeOf(cursor.table, token.text)
    if (type !== null) return type
    if (isColumnLeftOut(token.text)) throw notSimulated(`the column ${token.text}`)
    throw badRequest(`Could not find a property named '${token.text}' on type '${cursor.table.name}'.`)
}

const isLiteral = ({ text, quoted }: Token): boolean =>
    quoted ||
    text === "true" ||
    text === "false" ||
    text === "null" ||
    NUMBER.test(text) ||
    DATE.test(text) ||
    DATE_TIME.test(text) ||
    GUID.test(text)

const lower = (text: string): string => text.normalize("NFC").toLocaleLowerCase("vi")

const mismatch = (text: string) =>
    badRequest(`The literal '${text}' does not fit the type of the column it is compared with.`)

const momentOf = (text: string, type: "date" | "datetime"): DynamicsValue => {
    if (type === "date" && DATE_TIME.test(text)) throw notSimulated("comparing a date column with a date and time")
    if (type === "datetime" && DATE.test(text)) throw notSimulated("comparing a date and time column with a date")
    const wanted = type === "date" ? DATE : DATE_TIME
    if (!wanted.test(text) || Number.isNaN(Date.parse(text))) throw mismatch(text)
    return asValue(Date.parse(text))
}

/** The literal as the value a column of this type is compared with. */
const literalOf = (token: Token, type: DynamicsColumnType): DynamicsValue => {
    const { text, quoted } = token
    if (!quoted && text === "null") return asValue(null)
    if (quoted !== (type === "text")) throw mismatch(text)
    if (type === "text") return asValue(lower(text))
    if (type === "date" || type === "datetime") return asValue(momentOf(text, type))
    const wanted = type === "guid" ? GUID : NUMBER
    if (!wanted.test(text)) throw mismatch(text)
    return asValue(type === "guid" ? text.toLowerCase() : Number(text))
}

/** The value of a record in the form `literalOf` gives. */
export const comparable = (table: DynamicsTableInfo, row: DynamicsRow, name: string): DynamicsValue => {
    const value = valueOf(table, row, name)
    const type = typeOf(table, name)
    if (typeof value !== "string") return asValue(value)
    if (type === "datetime" || type === "date") return asValue(Date.parse(value))
    return asValue(type === "guid" ? value.toLowerCase() : lower(value))
}

/** Two values of one column in order; a text by the Vietnamese collation, anything else by size. */
export const orderOf = (left: DynamicsValue, right: DynamicsValue): number => {
    if (left === right) return 0
    if (left === null) return -1
    if (right === null) return 1
    if (typeof left === "string" || typeof right === "string") return String(left).localeCompare(String(right), "vi")
    return Number(left) - Number(right)
}

const holds = (comparator: Comparator, value: DynamicsValue, literal: DynamicsValue): boolean => {
    if (comparator === "eq") return value === literal
    if (comparator === "ne") return value !== literal
    if (value === null || literal === null) return false
    const order = orderOf(value, literal)
    if (comparator === "gt") return order > 0
    if (comparator === "ge") return order >= 0
    return comparator === "lt" ? order < 0 : order <= 0
}

const comparatorOf = (word: string): Comparator => {
    if (ARITHMETIC.has(word)) throw badRequest(`The operator "${word}" is not supported.`)
    if (!isComparator(word)) throw syntax(`"${word}" is no comparison operator`)
    return word
}

const comparison = (cursor: Cursor, column: Token): DynamicsPredicate => {
    if (isLiteral(column)) throw notSimulated("a literal on the left side of a comparison")
    const type = columnOf(cursor, column)
    const comparator = comparatorOf(next(cursor).text)
    const given = next(cursor)
    if (!isLiteral(given)) {
        columnOf(cursor, given)
        throw notSimulated("comparing a column with another column")
    }
    const literal = literalOf(given, type)
    const ordered = comparator !== "eq" && comparator !== "ne"
    if (ordered && (literal === null || type === "guid")) throw badRequest(`"${comparator}" cannot compare this value.`)
    const { table } = cursor
    return (row) => holds(comparator, comparable(table, row, column.text), literal)
}

const textFunction = (cursor: Cursor, name: TextFunction): DynamicsPredicate => {
    const column = next(cursor)
    if (columnOf(cursor, column) !== "text") throw badRequest(`${name} works on a text column only.`)
    demand(cursor, ",")
    const given = next(cursor)
    if (!given.quoted) throw badRequest(`${name} takes a text literal.`)
    demand(cursor, ")")
    const part = lower(given.text)
    if (name === "startswith" && /^[%_[]/.test(part)) throw badRequest("A leading wildcard is not supported.")
    if (name === "endswith" && /[%_\]]$/.test(part)) throw badRequest("A trailing wildcard is not supported.")
    if (WILDCARD.test(part)) throw notSimulated(`the wildcards % _ [ ] inside ${name}`)
    const { table } = cursor
    const test = {
        contains: (value: string) => value.includes(part),
        startswith: (value: string) => value.startsWith(part),
        endswith: (value: string) => value.endsWith(part),
    }[name]
    return (row) => {
        const value = comparable(table, row, column.text)
        return typeof value === "string" && test(value)
    }
}

const condition = (cursor: Cursor, token: Token): DynamicsPredicate => {
    cursor.conditions += 1
    if (cursor.conditions > MAX_CONDITIONS)
        throw badRequest("The query has more than 500 conditions.", DYNAMICS_CODE.tooManyConditions)
    if (token.quoted || !take(cursor, "(")) return comparison(cursor, token)
    if (!isTextFunction(token.text)) throw badRequest(`The function "${token.text}" is not supported.`)
    const found = textFunction(cursor, token.text)
    const after = cursor.tokens[cursor.at]?.text ?? ""
    if (COMPARATORS.has(after)) throw notSimulated("comparing the result of a function")
    return found
}

const either = (cursor: Cursor, depth: number): DynamicsPredicate => {
    const parts = [both(cursor, depth)]
    while (take(cursor, "or")) parts.push(both(cursor, depth))
    return (row) => parts.some((part) => part(row))
}

const both = (cursor: Cursor, depth: number): DynamicsPredicate => {
    const parts = [single(cursor, depth)]
    while (take(cursor, "and")) parts.push(single(cursor, depth))
    return (row) => parts.every((part) => part(row))
}

const single = (cursor: Cursor, depth: number): DynamicsPredicate => {
    if (depth > MAX_DEPTH) throw notSimulated("a $filter nested this deeply")
    if (take(cursor, "not")) {
        const inner = single(cursor, depth + 1)
        return (row) => !inner(row)
    }
    if (take(cursor, "(")) {
        const inner = either(cursor, depth + 1)
        demand(cursor, ")")
        return inner
    }
    return condition(cursor, next(cursor))
}

/** Reads a `$filter` over one table into a test of its records, or refuses it whole. */
export const filterOf = (table: DynamicsTableInfo, source: string): DynamicsPredicate => {
    const tokens = tokensOf(source)
    refuseLeftOut(tokens)
    const cursor: Cursor = { table, tokens, at: 0, conditions: 0 }
    const found = either(cursor, 0)
    const rest = tokens[cursor.at]
    if (!rest) return found
    if (ARITHMETIC.has(rest.text)) throw badRequest(`The operator "${rest.text}" is not supported.`)
    throw syntax(`"${rest.text}" is not expected there`)
}
