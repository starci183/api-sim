import { Module, type DynamicModule } from "@nestjs/common"
import { McpKeyScopeService } from "./mcp-key-scope.service"
import { McpShopToolsService } from "./mcp-shop-tools.service"
import { McpToolsService } from "./mcp-tools.service"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./mcp.module-definition"
import { McpService } from "./mcp.service"

@Module({})
/** The MCP server of the app: its tools over the simulator's services. */
export class McpModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [
                ...(base.providers ?? []),
                McpKeyScopeService,
                McpShopToolsService,
                McpToolsService,
                McpService,
            ],
            exports: [McpService],
        }
    }
}
