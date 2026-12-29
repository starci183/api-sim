import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { McpTool } from "./mcp.contracts"
import { McpServerClient } from "./mcp-server.client"

const DEFINITION = { name: "sample", version: "1.0.0", instructions: "A sample.", tools: [] }

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: [McpServerClient] }).compile()
    const written = { status: 0, headers: new Map<string, string>(), body: "" }
    const response = {
        status: (code: number) => (written.status = code),
        setHeader: (name: string, value: string) => written.headers.set(name, value),
        send: (body: string) => (written.body = body),
    }
    return { client: moduleRef.get(McpServerClient), written, response }
}

describe("McpServerClient.serve", () => {
    it("writes the protocol's JSON answer to an initialize request", async () => {
        const { client, written, response } = await build()
        const body = {
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "spec", version: "1" } },
        }
        const headers = { accept: "application/json, text/event-stream", "content-type": "application/json" }

        await client.serve(DEFINITION, { method: "POST", headers, body, response })

        expect(written.status).toBe(200)
        expect(written.body).toContain('"serverInfo":{"name":"sample","version":"1.0.0"}')
    })

    it("refuses an array of calls, each of which the rate limit would miss, and runs none", async () => {
        const { client, written, response } = await build()
        const tool = mock<McpTool>({ name: "one" })
        const ask = (id: number) => ({
            jsonrpc: "2.0",
            id,
            method: "tools/call",
            params: { name: "one", arguments: {} },
        })
        const headers = { accept: "application/json, text/event-stream", "content-type": "application/json" }

        await client.serve(
            { ...DEFINITION, tools: [tool] },
            { method: "POST", headers, body: [ask(1), ask(2)], response },
        )

        expect(written.status).toBe(400)
        expect(written.body).toContain('"code":-32600')
        expect(tool.run).not.toHaveBeenCalled()
    })

    it.each(["GET", "DELETE"])("refuses %s and says POST is allowed", async (method) => {
        const { client, written, response } = await build()

        await client.serve(DEFINITION, { method, headers: {}, body: undefined, response })

        expect(written.status).toBe(405)
        expect(written.headers.get("allow")).toBe("POST")
    })
})
