import { Injectable } from "@nestjs/common"
import { InjectScenariosService, type ScenariosService } from "@modules/domain/scenarios"
import {
    InjectControlAccessService,
    InjectControlShopService,
    type ControlAccessService,
    type ControlCaller,
    type ControlShopService,
} from "@modules/platform/simulation"
import { McpError, McpErrorCode } from "./errors/mcp.error"
import { MCP_KEY_RULES, type McpToolName } from "./mcp-key-scope.policy"
import { mcpAboutDelivery, mcpAboutRun, mcpAboutShop } from "./mcp-key-scope.schema"

@Injectable()
/** Holds an access key, on the MCP door, to the shops it made: the same line the control doors hold. */
export class McpKeyScopeService {
    constructor(
        @InjectControlShopService() private readonly shops: ControlShopService,
        @InjectControlAccessService() private readonly access: ControlAccessService,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {}

    /** The input the tool may run with, with the key's own shop filled in where none is named; or the refusal. */
    async admit(name: McpToolName, input: unknown, caller: ControlCaller): Promise<unknown> {
        const rule = MCP_KEY_RULES[name]
        if (rule === "refused") throw new McpError({ code: McpErrorCode.Forbidden })
        if (rule === "own") return this.atOwnShop(input, caller)
        if (rule === "named") this.named(input, caller)
        if (rule === "run") await this.ofOwnRun(input, caller)
        if (rule === "delivery") this.ofOwnDelivery(input, caller)
        return input
    }

    /** True for a shop the caller may open. */
    isOpenTo(shop: string, caller: ControlCaller): boolean {
        return this.access.isOpenTo(shop, caller)
    }

    private atOwnShop(input: unknown, caller: ControlCaller): unknown {
        const asked = mcpAboutShop.safeParse(input ?? {})
        if (!asked.success) return input
        if (asked.data.shop === undefined) return { ...asked.data, shop: this.shops.firstOf(caller) }
        this.shops.requireOpenTo(asked.data.shop, caller)
        return input
    }

    private named(input: unknown, caller: ControlCaller): void {
        const shop = mcpAboutShop.safeParse(input).data?.shop
        if (shop !== undefined) this.shops.requireOpenTo(shop, caller)
    }

    private async ofOwnRun(input: unknown, caller: ControlCaller): Promise<void> {
        const id = mcpAboutRun.safeParse(input).data?.run
        if (id !== undefined) await this.scenarios.run(id, (shop) => this.access.isOpenTo(shop, caller))
    }

    private ofOwnDelivery(input: unknown, caller: ControlCaller): void {
        const id = mcpAboutDelivery.safeParse(input).data?.deliveryId
        if (id !== undefined) this.shops.requireDelivery(id, caller)
    }
}
