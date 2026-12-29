import { Command } from "@nestjs/cqrs"
import type { CreatedAccessKey } from "@modules/domain/access-keys"
import type { ExecuteParams } from "@modules/platform/cqrs"
import type { CreateMcpKeyRequest } from "./create-mcp-key.contracts"

/** Makes a key for the caller. */
export class CreateMcpKeyCommand extends Command<CreatedAccessKey> {
    constructor(readonly params: ExecuteParams<CreateMcpKeyRequest>) {
        super()
    }
}
