import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { SCENARIOS, type ScenariosService } from "@modules/domain/scenarios"
import { CONTROL_SHOP, type ControlShopService } from "@modules/platform/simulation"
import { McpError, McpErrorCode } from "./errors/mcp.error"
import type { McpToolName } from "./mcp-key-scope.policy"
import { McpKeyScopeService } from "./mcp-key-scope.service"

const build = async () => {
    const shops = mock<ControlShopService>()
    shops.firstOf.mockReturnValue("mine")
    shops.isMadeBy.mockImplementation((id) => id === "mine")
    shops.requireMadeBy.mockImplementation((id) => {
        if (id !== "mine") throw new McpError({ code: McpErrorCode.Forbidden, params: { shop: id } })
    })
    const scenarios = mock<ScenariosService>()
    const moduleRef = await Test.createTestingModule({
        providers: [
            McpKeyScopeService,
            { provide: CONTROL_SHOP, useValue: shops },
            { provide: SCENARIOS, useValue: scenarios },
        ],
    }).compile()
    const scope = moduleRef.get(McpKeyScopeService)
    const admit = (name: McpToolName, input: unknown) => scope.admit(name, input, "key-1")
    return { admit, shops, scenarios }
}

describe("McpKeyScopeService.admit", () => {
    it("means the key's first shop where none is named", async () => {
        const { admit } = await build()

        await expect(admit("list_vendors", {})).resolves.toEqual({ shop: "mine" })
        await expect(admit("run_action", { vendor: "meta" })).resolves.toEqual({ vendor: "meta", shop: "mine" })
    })

    it.each<McpToolName>(["read_log", "get_vendor", "update_shop", "delete_shop", "play_scenario"])(
        "refuses another shop at %s",
        async (name) => {
            const { admit } = await build()

            await expect(admit(name, { shop: "theirs" })).rejects.toThrow("MCP_FORBIDDEN")
        },
    )

    it("never fills in the shop of a removal that names none", async () => {
        const { admit, shops } = await build()

        await expect(admit("delete_shop", {})).resolves.toEqual({})
        expect(shops.firstOf).not.toHaveBeenCalled()
    })

    it.each<McpToolName>([
        "read_clock",
        "move_clock",
        "list_profiles",
        "create_profile",
        "reset_data",
        "load_world",
        "load_sample_world",
    ])("refuses %s, which is everybody's", async (name) => {
        const { admit } = await build()

        await expect(admit(name, {})).rejects.toThrow("MCP_FORBIDDEN")
    })

    it("asks for the run and the delivery to be of the key's shops", async () => {
        const { admit, shops, scenarios } = await build()

        await admit("read_scenario_run", { run: "run-1" })
        await admit("replay_webhook", { deliveryId: "dlv_1" })

        expect(scenarios.run).toHaveBeenCalledWith("run-1", expect.any(Function))
        expect(shops.requireDelivery).toHaveBeenCalledWith("dlv_1", "key-1")
    })

    it("leaves an input of another shape for the tool's schema to refuse", async () => {
        const { admit, shops } = await build()

        await expect(admit("get_vendor", { shop: 5 })).resolves.toEqual({ shop: 5 })
        expect(shops.requireMadeBy).not.toHaveBeenCalled()
    })
})
