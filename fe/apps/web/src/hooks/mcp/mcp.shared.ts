import { MCP_SERVER_NAME } from "@/modules/config"

/** The AI programs the page has a setup text for; `other` is any program that takes an address and a header. */
export const MCP_CLIENTS = ["claude", "cursor", "codex", "other"] as const

/** One of {@link MCP_CLIENTS}. */
export type McpClient = (typeof MCP_CLIENTS)[number]

/** What stands where a key goes, in every sample but the once-only view. */
export const KEY_PLACEHOLDER = "apisim_…"

/** The value of the `Authorization` header of a key. */
export const authorizationOf = (key: string): string => `Bearer ${key}`

/** One line with double quotes, which PowerShell, cmd, bash and zsh all take; `--scope user` is every project. */
const claude = (url: string, key: string): string =>
    `claude mcp add --scope user --transport http ${MCP_SERVER_NAME} ${url} --header "Authorization: ${authorizationOf(key)}"`

const cursor = (url: string, key: string): string =>
    [
        "{",
        '  "mcpServers": {',
        `    ${JSON.stringify(MCP_SERVER_NAME)}: {`,
        `      "url": ${JSON.stringify(url)},`,
        `      "headers": { "Authorization": ${JSON.stringify(authorizationOf(key))} }`,
        "    }",
        "  }",
        "}",
    ].join("\n")

const codex = (url: string, key: string): string =>
    [
        `[mcp_servers.${MCP_SERVER_NAME}]`,
        `url = ${JSON.stringify(url)}`,
        "",
        `[mcp_servers.${MCP_SERVER_NAME}.http_headers]`,
        `Authorization = ${JSON.stringify(authorizationOf(key))}`,
    ].join("\n")

const other = (url: string, key: string): string => [url, `Authorization: ${authorizationOf(key)}`].join("\n")

const BUILDERS: Readonly<Record<McpClient, (url: string, key: string) => string>> = { claude, cursor, codex, other }

/**
 * The setup text of one AI program, for the MCP door at `url` with `key`: the command of Claude Code, `~/.cursor/mcp.json`,
 * `~/.codex/config.toml`, or the address and the header. The server speaks streamable HTTP.
 */
export const setupTextOf = (client: McpClient, url: string, key: string = KEY_PLACEHOLDER): string =>
    BUILDERS[client](url, key)
