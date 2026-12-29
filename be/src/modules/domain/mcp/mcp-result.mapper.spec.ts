import { Test } from "@nestjs/testing"
import { MCP_TEXT_MAX, mcpResultText } from "./mcp-result.mapper"

const SUBJECT: unique symbol = Symbol("domain.mcp.result-mapper")

/** The function under test. */
interface Subject {
    readonly mcpResultText: typeof mcpResultText
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { mcpResultText } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("mcpResultText", () => {
    it("writes JSON and cuts every long text, saying how much it cut", async () => {
        const subject = await build()

        expect(subject.mcpResultText({ a: 1, b: ["short"] })).toBe('{"a":1,"b":["short"]}')
        expect(subject.mcpResultText({ body: "x".repeat(MCP_TEXT_MAX + 3) })).toContain("[cut: 3 more characters]")
        expect(subject.mcpResultText(undefined)).toBe("null")
    })
})
