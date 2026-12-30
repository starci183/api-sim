import { Module } from "@nestjs/common"
import { ListMcpKeysHandler } from "./application/list-mcp-keys.handler"
import { CreateMcpKeyHandler } from "./application/create-mcp-key.handler"
import { RevokeMcpKeyHandler } from "./application/revoke-mcp-key.handler"
import { ConfigurableModuleClass } from "./mcp-keys.module-definition"

@Module({
    providers: [ListMcpKeysHandler, CreateMcpKeyHandler, RevokeMcpKeyHandler],
})
/** The application handlers of a person's access keys. */
export class McpKeysModule extends ConfigurableModuleClass {}
