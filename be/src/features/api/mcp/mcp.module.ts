import { Module } from "@nestjs/common"
import { ServeMcpHandler } from "./application/serve-mcp.handler"
import { ConfigurableModuleClass } from "./mcp.module-definition"

@Module({
    providers: [ServeMcpHandler],
})
/** The application handler of the MCP door. */
export class McpFeatureModule extends ConfigurableModuleClass {}
