import { Injectable } from "@nestjs/common"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import type { McpCall, McpServerDefinition } from "./mcp.contracts"
import { MCP_TRANSPORT } from "./mcp.config"

/** What the transport answered, before it is written. */
interface McpReply {
    readonly status: number
    readonly headers: Readonly<Record<string, string>>
    readonly body: string
}

const BAD_REQUEST = 400
const METHOD_NOT_ALLOWED = 405
const JSON_RPC_REFUSED = -32_000
const JSON_RPC_INVALID = -32_600

const serverOf = (definition: McpServerDefinition): McpServer => {
    const server = new McpServer(
        { name: definition.name, version: definition.version },
        { instructions: definition.instructions },
    )
    for (const tool of definition.tools) {
        server.registerTool(
            tool.name,
            {
                title: tool.title,
                description: tool.description,
                inputSchema: tool.inputSchema,
                annotations: tool.annotations,
            },
            async (input: unknown): Promise<CallToolResult> => {
                const outcome = await tool.run(input)
                return { content: [{ type: "text", text: outcome.text }], isError: outcome.isError }
            },
        )
    }
    return server
}

const refusal = (status: number, code: number, message: string): McpReply => ({
    status,
    headers: {
        "content-type": "application/json",
        ...(status === METHOD_NOT_ALLOWED && { allow: MCP_TRANSPORT.method }),
    },
    body: JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }),
})

const answerOf = async (definition: McpServerDefinition, call: McpCall): Promise<McpReply> => {
    const server = serverOf(definition)
    const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true })
    await server.connect(transport)
    try {
        const headers = Object.fromEntries(
            MCP_TRANSPORT.headers.flatMap((name) => {
                const value = call.headers[name]
                return typeof value === "string" ? [[name, value]] : []
            }),
        )
        const request = new Request(MCP_TRANSPORT.url, { method: call.method, headers })
        const response = await transport.handleRequest(request, { parsedBody: call.body })
        return {
            status: response.status,
            headers: Object.fromEntries(response.headers),
            body: await response.text(),
        }
    } finally {
        await server.close()
    }
}

const replyTo = async (definition: McpServerDefinition, call: McpCall): Promise<McpReply> => {
    if (call.method !== MCP_TRANSPORT.method)
        return refusal(METHOD_NOT_ALLOWED, JSON_RPC_REFUSED, "Method not allowed.")
    // The rate limit counts requests, and the SDK runs up to 100 calls of one array.
    if (Array.isArray(call.body)) return refusal(BAD_REQUEST, JSON_RPC_INVALID, "Send one call in each request.")
    return await answerOf(definition, call)
}

@Injectable()
/** The one owner of the MCP SDK: answers one request with a server and a transport of its own, so nothing is kept between calls. */
export class McpServerClient {
    /** Writes the answer of a request over streamable HTTP with a JSON body; any method but POST is refused with 405, an array of calls with 400. */
    async serve(definition: McpServerDefinition, call: McpCall): Promise<void> {
        const answer = await replyTo(definition, call)
        call.response.status(answer.status)
        for (const [name, value] of Object.entries(answer.headers)) call.response.setHeader(name, value)
        call.response.send(answer.body)
    }
}
