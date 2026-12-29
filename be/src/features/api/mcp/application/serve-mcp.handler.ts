import { CommandHandler } from "@nestjs/cqrs"
import { InjectMcpService, type McpService } from "@modules/domain/mcp"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { ServeMcpCommand } from "./serve-mcp.command"

@CommandHandler(ServeMcpCommand)
/** Hands the request to the MCP server. */
export class ServeMcpHandler extends ICQRSHandler<ServeMcpCommand, void> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectMcpService() private readonly mcp: McpService,
    ) {
        super(logger)
    }

    protected override process(command: ServeMcpCommand): Promise<void> {
        return this.mcp.serve(command.params.request)
    }
}
