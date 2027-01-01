import { Injectable } from "@nestjs/common"
import { InjectMcpServerClient, type McpServerClient } from "@modules/integrations/mcp"
import type { McpRequest } from "./mcp.contracts"
import { MCP_INSTRUCTIONS, MCP_SERVER_NAME, MCP_SERVER_VERSION } from "./mcp.policy"
import { McpToolsService } from "./mcp-tools.service"

@Injectable()
/** The MCP server of the app: who it is, and its answer to one request. */
export class McpService {
    constructor(
        @InjectMcpServerClient() private readonly client: McpServerClient,
        private readonly tools: McpToolsService,
    ) {}

    /** Writes the answer of one request of the MCP door. */
    serve(request: McpRequest): Promise<void> {
        return this.client.serve(
            {
                name: MCP_SERVER_NAME,
                version: MCP_SERVER_VERSION,
                instructions: MCP_INSTRUCTIONS,
                tools: this.tools.tools(request.language, request.caller),
            },
            request,
        )
    }
}
