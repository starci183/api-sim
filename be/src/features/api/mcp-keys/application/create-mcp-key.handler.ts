import { CommandHandler } from "@nestjs/cqrs"
import { InjectAccessKeysService, type AccessKeysService, type CreatedAccessKey } from "@modules/domain/access-keys"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { CreateMcpKeyCommand } from "./create-mcp-key.command"

@CommandHandler(CreateMcpKeyCommand)
/** Makes a key for the caller. */
export class CreateMcpKeyHandler extends ICQRSHandler<CreateMcpKeyCommand, CreatedAccessKey> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectAccessKeysService() private readonly keys: AccessKeysService,
    ) {
        super(logger)
    }

    protected override process(command: CreateMcpKeyCommand): Promise<CreatedAccessKey> {
        return this.keys.create(command.params.principal.id, command.params.request.name)
    }
}
