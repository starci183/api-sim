import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import {
    CONTROL_SHOP,
    CONTROL_WORLD,
    type ControlShopService,
    type ControlWorldService,
} from "@modules/platform/simulation"
import type { McpToolOf } from "./mcp.contracts"
import { McpShopToolsService } from "./mcp-shop-tools.service"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

const plainTool: McpToolOf = (name, title, description, inputSchema, annotations, run) => ({
    name,
    title,
    description,
    inputSchema,
    annotations,
    run: async (input) => ({ text: JSON.stringify(await run(inputSchema.parse(input))), isError: false }),
})

const build = async () => {
    const shops = mock<ControlShopService>()
    const world = mock<ControlWorldService>()
    const moduleRef = await Test.createTestingModule({
        providers: [
            McpShopToolsService,
            { provide: CONTROL_SHOP, useValue: shops },
            { provide: CONTROL_WORLD, useValue: world },
        ],
    }).compile()
    const tools = moduleRef.get(McpShopToolsService).tools(plainTool, OPERATOR)
    const run = (name: string, input: unknown) => tools.find((one) => one.name === name)?.run(input)
    return { tools, run, shops, world }
}

describe("McpShopToolsService.tools", () => {
    it("says which of them throw data away", async () => {
        const { tools } = await build()

        const destructive = tools.filter((tool) => tool.annotations.destructiveHint).map((tool) => tool.name)

        expect(destructive).toEqual(["delete_shop", "load_world", "load_sample_world"])
    })

    it("changes only what update_shop names, at the shop it names", async () => {
        const { run, shops } = await build()

        await run("update_shop", { shop: "second", places: { zalo: { description: "BETA" } } })

        expect(shops.update).toHaveBeenCalledWith("second", { places: { zalo: { description: "BETA" } } })
    })

    it("only reads a world when asked to check it", async () => {
        const { run, world } = await build()
        const file = { apiSimWorld: 1, people: [], shops: [] }

        await run("load_world", { world: file, check: true })
        await run("load_world", { world: file })

        expect(world.load.mock.calls).toEqual([
            [file, true],
            [file, false],
        ])
    })
})
