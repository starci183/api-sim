import { Command } from "@nestjs/cqrs"
import type { AccessKeyRevoked } from "@modules/domain/access-keys"
import type { ExecuteParams } from "@modules/platform/cqrs"
import type { RevokeMcpKeyRequest } from "./revoke-mcp-key.contracts"

/** Revokes a key of the caller. */
export class RevokeMcpKeyCommand extends Command<AccessKeyRevoked> {
    constructor(readonly params: ExecuteParams<RevokeMcpKeyRequest>) {
        super()
    }
}
