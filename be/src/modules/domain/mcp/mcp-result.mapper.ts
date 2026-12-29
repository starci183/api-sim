/** Turns what a service answers into the text a model reads, long texts cut and said to be cut. */

/** Longest text of one string in an answer, such as a log body or the content of a file. */
export const MCP_TEXT_MAX = 2000

const cutText = (value: string): string =>
    value.length > MCP_TEXT_MAX
        ? `${value.slice(0, MCP_TEXT_MAX)}... [cut: ${value.length - MCP_TEXT_MAX} more characters]`
        : value

/** The answer as JSON text, every long string cut. */
export const mcpResultText = (value: unknown): string =>
    JSON.stringify(value, (_key, part: unknown) => (typeof part === "string" ? cutText(part) : part)) ?? "null"
