import type { GoogleFile } from "./google.contracts"

/** Says whether a file matches. */
export type GoogleMatch = (file: GoogleFile) => boolean

/** One piece of a query: a quoted text, a comparison sign or a bare word. */
const TOKEN = /'(?:[^'\\]|\\.)*'|!=|>=|<=|[=<>]|\w+/g

const unquoted = (value: string): string => value.slice(1, -1).replaceAll(/\\(.)/g, "$1")

const compare = (operator: string, one: number, two: number): boolean => {
    if (operator === ">") return one > two
    if (operator === "<") return one < two
    if (operator === ">=") return one >= two
    if (operator === "<=") return one <= two
    return operator === "=" ? one === two : one !== two
}

const textOf = (file: GoogleFile): string =>
    file.content === null ? file.name : `${file.name} ${Buffer.from(file.content, "base64").toString("utf8")}`

/** The fields a text is searched or compared in. */
const TEXT_FIELDS: Readonly<Record<string, (file: GoogleFile) => string>> = {
    name: (file) => file.name,
    mimeType: (file) => file.mimeType,
    fullText: textOf,
}

/** The test of a text field: `contains` for all three, `=` and `!=` for the name and the type. */
const textClause = (field: string, operator: string, value: string): GoogleMatch | null => {
    const read = TEXT_FIELDS[field]
    if (!read) return null
    if (operator === "contains") return (file) => read(file).toLowerCase().includes(value.toLowerCase())
    if (field === "fullText" || (operator !== "=" && operator !== "!=")) return null
    return (file) => (read(file) === value) === (operator === "=")
}

const timeClause = (field: string, operator: string, value: string): GoogleMatch | null => {
    const instant = Date.parse(value)
    if ((field !== "modifiedTime" && field !== "createdTime") || Number.isNaN(instant) || operator === "contains")
        return null
    const of = (file: GoogleFile) => Date.parse(field === "modifiedTime" ? file.modified : file.created)
    return (file) => compare(operator, of(file), instant)
}

/** The test of one `field operator value`, or null when Drive would refuse it. */
const clause = (field: string, operator: string, raw: string): GoogleMatch | null => {
    const value = raw.startsWith("'") ? unquoted(raw) : raw
    if (field !== "trashed") return textClause(field, operator, value) ?? timeClause(field, operator, value)
    if (operator !== "=" && operator !== "!=") return null
    return (file) => (file.trashed === (value === "true")) === (operator === "=")
}

/** The test of the three pieces of one term: `'id' in parents`, or a field, a sign and a value. */
const term = (first: string, sign: string, last: string): GoogleMatch | null => {
    if (first.startsWith("'")) {
        if (sign !== "in" || last !== "parents") return null
        // `root` names the top of the Drive, where a file has no parent
        const folder = unquoted(first) === "root" ? null : unquoted(first)
        return (file) => file.parentId === folder
    }
    return last.startsWith("'") || last === "true" || last === "false" ? clause(first, sign, last) : null
}

/** Whether what follows a term is right: nothing at the end, or `and` with another term after it. */
const joins = (joiner: string | undefined, last: boolean): boolean =>
    joiner === undefined || (joiner === "and" && !last)

/**
 * The common forms of the Drive `q`, joined by `and`; null for anything else.
 * guess: `or`, `not` and brackets exist at Google and are refused here.
 */
export const driveQuery = (query: string): GoogleMatch | null => {
    if (query.replaceAll(TOKEN, "").trim() !== "") return null
    const pieces = query.match(TOKEN) ?? []
    const tests: Array<GoogleMatch> = []
    for (let at = 0; at < pieces.length; at += 4) {
        const [first = "", sign = "", last = "", joiner] = pieces.slice(at, at + 4)
        const test = term(first, sign, last)
        if (!test || !joins(joiner, at + 4 === pieces.length)) return null
        tests.push(test)
    }
    return (file) => tests.every((test) => test(file))
}
