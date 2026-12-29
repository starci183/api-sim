import { CommandHandler } from "@nestjs/cqrs"
import { InjectAccessKeysService, type AccessKeysService, type AccessKeyRevoked } from "@modules/domain/access-keys"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { RevokeMcpKeyCommand } from "./revoke-mcp-key.command"

@CommandHandler(RevokeMcpKeyCommand)
/** Revokes a key of the caller. */
export class RevokeMcpKeyHandler extends ICQRSHandler<RevokeMcpKeyCommand, AccessKeyRevoked> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectAccessKeysService() private readonly keys: AccessKeysService,
    ) {
        super(logger)
    }

    protected override process(command: RevokeMcpKeyCommand): Promise<AccessKeyRevoked> {
        return this.keys.revoke(command.params.principal.id, command.params.request.id)
    }
}
