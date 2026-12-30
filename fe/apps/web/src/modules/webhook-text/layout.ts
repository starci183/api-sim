const INDENT = "  "

/** One string of a JSON text, one bracket or separator, or a run of anything else. */
const TOKEN = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g

const isJson = (text: string): boolean => {
    try {
        JSON.parse(text)
        return true
    } catch {
        return false
    }
}

const OPENING: ReadonlySet<string> = new Set(["{", "["])
const CLOSING: ReadonlySet<string> = new Set(["}", "]"])

const lineAt = (depth: number): string => `\n${INDENT.repeat(depth)}`

/** One token with the blanks around it: `depth` counts the brackets open before it. */
const spaced = (token: string, before: string | undefined, after: string | undefined, depth: number): string => {
    if (CLOSING.has(token)) return OPENING.has(before ?? "") ? token : `${lineAt(depth - 1)}${token}`
    if (OPENING.has(token)) return CLOSING.has(after ?? "") ? token : `${token}${lineAt(depth + 1)}`
    if (token === ",") return `,${lineAt(depth)}`
    return token === ":" ? ": " : token
}

/**
 * A JSON body with one value a line. Only blanks between the values are added: every value keeps the characters it came
 * in, so an escaped letter stays escaped, as it was signed. A body that is not JSON comes back as it is.
 */
export const laidOutBody = (body: string): string => {
    const tokens = isJson(body) ? (body.match(TOKEN) ?? []) : []
    if (tokens.length < 2) return body
    let depth = 0
    let text = ""
    for (const [index, token] of tokens.entries()) {
        text += spaced(token, tokens[index - 1], tokens[index + 1], depth)
        if (OPENING.has(token)) depth += 1
        else if (CLOSING.has(token)) depth -= 1
    }
    return text
}
