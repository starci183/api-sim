import { Test } from "@nestjs/testing"
import { MCP_VENDORS, mcpClient, mcpProviders, reachedBy, simSourcesOf } from "@tests/fixtures/builders/mcp.builder"
import { ControlViewService, WebhookSenderService } from "@modules/platform/simulation"
import catalog from "../../../../contracts/api/api-sim@1.tools.json"
import { MCP_SERVER_NAME, MCP_SERVER_VERSION } from "./mcp.policy"

const NOT_FOUND = "SIMULATION_NOT_FOUND"

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: mcpProviders() }).compile()
    const client = await mcpClient(moduleRef)
    return { moduleRef, ...client, view: moduleRef.get(ControlViewService) }
}

describe("the MCP server over the whole simulator", () => {
    it("lists the tools of the committed catalog", async () => {
        const { moduleRef, post } = await build()

        const { result } = await post("tools/list", {})

        expect({
            contract: "api-sim@1",
            server: { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION },
            tools: result.tools,
        }).toEqual(catalog)
        await moduleRef.close()
    })

    it("describes itself as the server api-sim with its instructions", async () => {
        const { moduleRef, post } = await build()

        const { result } = await post("initialize", {
            protocolVersion: "2025-06-18",
            capabilities: {},
            clientInfo: { name: "spec", version: "1" },
        })

        expect(result.serverInfo).toEqual({ name: "api-sim", version: MCP_SERVER_VERSION })
        expect(result.instructions).toContain("list_vendors, set_webhook, run_action, read_log")
        await moduleRef.close()
    })

    it.each(["GET", "DELETE"])("refuses %s with 405", async (method) => {
        const { moduleRef, send } = await build()

        await expect(send(method)).resolves.toBe(405)
        await moduleRef.close()
    })

    it("answers a domain refusal as a tool error in the words a person reads", async () => {
        const { moduleRef, call } = await build()

        const answer = await call("get_vendor", { vendor: "nobody" })

        expect(answer.isError).toBe(true)
        expect(answer.json).toEqual({ code: NOT_FOUND, message: `words of ${NOT_FOUND}` })
        await moduleRef.close()
    })

    it("runs a transfer and reads it back in the log", async () => {
        const { moduleRef, call } = await build()

        await call("set_webhook", { vendor: "sepay", webhookUrl: "http://127.0.0.1:9/webhook" })
        const made = await call("run_action", {
            vendor: "sepay",
            action: "transfers",
            input: { amount: 1000, content: "DH1" },
        })
        await moduleRef.get(WebhookSenderService).settled()
        const log = await call("read_log", { vendor: "sepay" })

        expect(made.isError).toBe(false)
        expect(log.text).toContain("DH1")
        await moduleRef.close()
    })
})

describe("the action catalog of the MCP server and the control door", () => {
    it("lists for list_actions what the control door answers, with the words added", async () => {
        const { moduleRef, call, view } = await build()

        const listed = await call("list_actions", {})
        const forms = await view.forms()

        expect(listed.json).toMatchObject(forms)
        expect(forms).toHaveLength(MCP_VENDORS.flatMap((vendor) => vendor.actions).length)
        await moduleRef.close()
    })

    it("has for every action an example its own schema accepts", () => {
        const refused = MCP_VENDORS.flatMap((vendor) =>
            vendor.actions
                .filter((action) => action.example === undefined || !action.input.safeParse(action.example).success)
                .map((action) => `${vendor.id}.${action.name}`),
        )

        expect(refused).toEqual([])
    })

    it("has for every action an example the action takes; one naming a thing made at run time is refused", async () => {
        const { moduleRef, call } = await build()
        const wrong: Array<string> = []

        for (const vendor of MCP_VENDORS)
            for (const action of vendor.actions) {
                const answer = await call("run_action", {
                    vendor: vendor.id,
                    action: action.name,
                    input: action.example,
                })
                const placeholder = JSON.stringify(action.example).includes("the id of")
                if (answer.isError !== placeholder) wrong.push(`${vendor.id}.${action.name} ${answer.text}`)
                await call("reset_data", {})
            }

        expect(wrong).toEqual([])
        await moduleRef.close()
    })

    it("points every x-sim-source at a list the state view or the profiles hold", async () => {
        const { moduleRef, view } = await build()
        const lost: Array<string> = []

        for (const form of await view.forms())
            for (const source of simSourcesOf(form.input)) {
                const root = source === "profiles" ? { profiles: [] } : (await view.vendor(form.vendor)).state
                if (reachedBy(root, source) === undefined) lost.push(`${form.id} ${source}`)
            }

        expect(lost).toEqual([])
        await moduleRef.close()
    })
})
