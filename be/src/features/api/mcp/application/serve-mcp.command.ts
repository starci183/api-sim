import { Command } from "@nestjs/cqrs"
import type { McpRequest } from "@modules/domain/mcp"
import type { PublicExecuteParams } from "@modules/platform/cqrs"

/** Answers one request of an AI client. The key is proven by the door's guard; no operation reads the caller. */
export class ServeMcpCommand extends Command<void> {
    constructor(readonly params: PublicExecuteParams<McpRequest>) {
        super()
    }
}
