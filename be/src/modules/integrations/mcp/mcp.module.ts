import { Module, type DynamicModule } from "@nestjs/common"
import { McpServerClient } from "./mcp-server.client"
import { MCP_SERVER_CLIENT } from "./mcp.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./mcp.module-definition"

@Module({})
/** The MCP protocol of the app, over the official SDK. */
export class McpServerModule extends ConfigurableModuleClass {
    /** Registers the integration once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [...(base.providers ?? []), { provide: MCP_SERVER_CLIENT, useClass: McpServerClient }],
            exports: [MCP_SERVER_CLIENT],
        }
    }
}
