import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { McpServerClient } from "./mcp-server.client"

/** Token of the MCP server client, exported so a spec can provide it. */
export const MCP_SERVER_CLIENT: unique symbol = Symbol("integrations.mcp.client")

/** Injects the MCP server client. Parameter type: McpServerClient. */
export const InjectMcpServerClient = (): TypedParameterDecorator<McpServerClient> =>
    injector<McpServerClient>(MCP_SERVER_CLIENT)
