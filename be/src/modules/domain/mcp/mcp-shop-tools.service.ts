import { Injectable } from "@nestjs/common"
import type { McpTool } from "@modules/integrations/mcp"
import {
    InjectControlShopService,
    InjectControlWorldService,
    type ControlShopService,
    type ControlWorldService,
} from "@modules/platform/simulation"
import { toolHints } from "./mcp-hints.policy"
import { mcpCreateShopInput, mcpLoadWorldInput, mcpShopIdInput, mcpUpdateShopInput } from "./mcp-shop.schema"
import type { McpToolOf } from "./mcp.contracts"
import { mcpNoInput } from "./mcp.schema"

@Injectable()
/** The tools for the invented shops and for the world file. */
export class McpShopToolsService {
    constructor(
        @InjectControlShopService() private readonly shops: ControlShopService,
        @InjectControlWorldService() private readonly world: ControlWorldService,
    ) {}

    /** Every tool, made by `tool`; with `keyId`, the shops listed and made are that access key's. */
    tools(tool: McpToolOf, keyId?: string): Array<McpTool> {
        return [...this.shopTools(tool, keyId), ...this.worldTools(tool)]
    }

    private shopTools(tool: McpToolOf, keyId: string | undefined): Array<McpTool> {
        return [
            tool(
                "list_shops",
                "List shops",
                "The invented shops. Each has an app, keys, a webhook address and data of its own at every vendor. The first is the one meant wherever no shop is named.",
                mcpNoInput,
                toolHints("read"),
                () => this.shops.list(undefined, keyId),
            ),
            tool(
                "create_shop",
                "Add a shop",
                "Adds an invented shop, with new keys at every vendor and no data yet. Never give the name or picture of a real shop.",
                mcpCreateShopInput,
                toolHints("act"),
                (input) => this.shops.create(input, keyId),
            ),
            tool(
                "update_shop",
                "Change a shop",
                "Changes what a shop shows at the vendors named, or its bank accounts. One vendor changes no other.",
                mcpUpdateShopInput,
                toolHints("set"),
                ({ shop, ...input }) => this.shops.update(shop, input),
            ),
            tool(
                "delete_shop",
                "Delete a shop",
                "Deletes a shop with its keys and data; the last one stays. It is shared by everybody on this installation; ask before you call it.",
                mcpShopIdInput,
                toolHints("destroy"),
                ({ shop }) => this.shops.remove(shop),
            ),
        ]
    }

    private worldTools(tool: McpToolOf): Array<McpTool> {
        return [
            tool(
                "load_world",
                "Load a world",
                "Replaces the shops, the people and their data by those of a world file, or with check only lists its mistakes. A file with a mistake changes nothing. It is shared by everybody on this installation; ask before you call it.",
                mcpLoadWorldInput,
                toolHints("destroy"),
                ({ world, check }) => this.world.load(world, check === true),
            ),
            tool(
                "load_sample_world",
                "Return to the sample",
                "Throws away every shop and person and returns to the built-in sample. It is shared by everybody on this installation; ask before you call it.",
                mcpNoInput,
                toolHints("destroy"),
                () => this.world.sample(),
            ),
        ]
    }
}
