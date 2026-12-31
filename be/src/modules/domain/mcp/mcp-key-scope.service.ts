import { Injectable } from "@nestjs/common"
import { InjectScenariosService, type ScenariosService } from "@modules/domain/scenarios"
import { InjectControlShopService, type ControlShopService } from "@modules/platform/simulation"
import { McpError, McpErrorCode } from "./errors/mcp.error"
import { MCP_KEY_RULES, type McpToolName } from "./mcp-key-scope.policy"
import { mcpAboutDelivery, mcpAboutRun, mcpAboutShop } from "./mcp-key-scope.schema"

@Injectable()
/** Holds an access key, on the MCP door, to the shops it made: the same line the control doors hold. */
export class McpKeyScopeService {
    constructor(
        @InjectControlShopService() private readonly shops: ControlShopService,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {}

    /** The input the tool may run with, with the key's own shop filled in where none is named; or the refusal. */
    async admit(name: McpToolName, input: unknown, keyId: string): Promise<unknown> {
        const rule = MCP_KEY_RULES[name]
        if (rule === "refused") throw new McpError({ code: McpErrorCode.Forbidden })
        if (rule === "own") return this.atOwnShop(input, keyId)
        if (rule === "named") this.named(input, keyId)
        if (rule === "run") await this.ofOwnRun(input, keyId)
        if (rule === "delivery") this.ofOwnDelivery(input, keyId)
        return input
    }

    private atOwnShop(input: unknown, keyId: string): unknown {
        const asked = mcpAboutShop.safeParse(input ?? {})
        if (!asked.success) return input
        if (asked.data.shop === undefined) return { ...asked.data, shop: this.shops.firstOf(keyId) }
        this.shops.requireMadeBy(asked.data.shop, keyId)
        return input
    }

    private named(input: unknown, keyId: string): void {
        const shop = mcpAboutShop.safeParse(input).data?.shop
        if (shop !== undefined) this.shops.requireMadeBy(shop, keyId)
    }

    private async ofOwnRun(input: unknown, keyId: string): Promise<void> {
        const id = mcpAboutRun.safeParse(input).data?.run
        if (id !== undefined) await this.scenarios.run(id, (shop) => this.shops.isMadeBy(shop, keyId))
    }

    private ofOwnDelivery(input: unknown, keyId: string): void {
        const id = mcpAboutDelivery.safeParse(input).data?.deliveryId
        if (id !== undefined) this.shops.requireDelivery(id, keyId)
    }
}
