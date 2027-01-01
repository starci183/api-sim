import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { MCP_SERVER_CLIENT, type McpServerClient } from "@modules/integrations/mcp"
import { MCP_INSTRUCTIONS } from "./mcp.policy"
import { McpService } from "./mcp.service"
import { McpToolsService } from "./mcp-tools.service"

const KEY = { id: "person", accessKeyId: "key-1" }

const build = async () => {
    const client = mock<McpServerClient>()
    const tools = mock<McpToolsService>()
    tools.tools.mockReturnValue([])
    const moduleRef = await Test.createTestingModule({
        providers: [
            McpService,
            { provide: MCP_SERVER_CLIENT, useValue: client },
            { provide: McpToolsService, useValue: tools },
        ],
    }).compile()
    return { service: moduleRef.get(McpService), client, tools }
}

describe("McpService.serve", () => {
    it("answers the request as the server api-sim, with its tools in the caller's language", async () => {
        const { service, client, tools } = await build()
        const response = { status: jest.fn(), setHeader: jest.fn(), send: jest.fn() }
        const request = { method: "POST", headers: {}, body: {}, caller: KEY, language: "en", response }

        await service.serve(request)

        const [definition, call] = client.serve.mock.calls[0] ?? []
        expect(definition).toEqual({
            name: "api-sim",
            version: "1.0.0",
            instructions: MCP_INSTRUCTIONS,
            tools: [],
        })
        expect(call).toBe(request)
        expect(tools.tools.mock.calls).toEqual([["en", KEY]])
    })
})
