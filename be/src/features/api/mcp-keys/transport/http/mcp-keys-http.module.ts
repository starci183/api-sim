import { Module } from "@nestjs/common"
import { McpKeysModule } from "../../mcp-keys.module"
import { ListMcpKeysController } from "./list-mcp-keys.controller"
import { CreateMcpKeyController } from "./create-mcp-key.controller"
import { RevokeMcpKeyController } from "./revoke-mcp-key.controller"
import { ConfigurableModuleClass } from "./mcp-keys-http.module-definition"

@Module({
    imports: [McpKeysModule.register({})],
    controllers: [ListMcpKeysController, CreateMcpKeyController, RevokeMcpKeyController],
})
/** The HTTP doors of mcp-keys. */
export class McpKeysHttpModule extends ConfigurableModuleClass {}
