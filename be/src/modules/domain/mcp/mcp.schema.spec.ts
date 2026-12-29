import { mcpLogInput, mcpRunActionInput, mcpWebhookInput } from "./mcp.schema"

const takesRunAction = (value: unknown): boolean => mcpRunActionInput.safeParse(value).success
const takesWebhook = (value: unknown): boolean => mcpWebhookInput.safeParse(value).success
const takesLog = (value: unknown): boolean => mcpLogInput.safeParse(value).success

describe("the MCP tool inputs", () => {
    it("take the values of an action: texts, numbers, yes or no and lists of texts", () => {
        const input = { amount: 1, content: "DH1", allow: true, pageIds: ["a"] }
        const nested = { vendor: "sepay", action: "transfers", input: { deep: { deeper: 1 } } }

        expect(takesRunAction({ vendor: "sepay", action: "transfers", input })).toBe(true)
        expect(takesRunAction(nested)).toBe(false)
    })

    it("refuse an unknown field, too many settings and a log limit above a hundred", () => {
        const values = Object.fromEntries(Array.from({ length: 101 }, (_, index) => [`k${index}`, "v"]))

        expect(takesWebhook({ vendor: "sepay", other: 1 })).toBe(false)
        expect(takesWebhook({ vendor: "sepay", values })).toBe(false)
        expect(takesLog({ limit: 101 })).toBe(false)
        expect(takesLog({ q: "x".repeat(201) })).toBe(false)
        expect(takesLog({ failed: "true" })).toBe(false)
    })
})
