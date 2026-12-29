import { Module } from "@nestjs/common"
import { McpFeatureModule } from "../../mcp.module"
import { McpController } from "./mcp.controller"
import { ConfigurableModuleClass } from "./mcp-http.module-definition"

@Module({
    imports: [McpFeatureModule.register({})],
    controllers: [McpController],
})
/** The HTTP doors of mcp. */
export class McpHttpModule extends ConfigurableModuleClass {}
