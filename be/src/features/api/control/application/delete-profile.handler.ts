import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlProfileService, type Done, InjectControlProfileService } from "@modules/platform/simulation"
import { DeleteProfileCommand } from "./delete-profile.command"

@CommandHandler(DeleteProfileCommand)
/** Removes a profile. */
export class DeleteProfileHandler extends ICQRSHandler<DeleteProfileCommand, Done> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlProfileService() private readonly profiles: ControlProfileService,
    ) {
        super(logger)
    }

    protected override process(command: DeleteProfileCommand): Promise<Done> {
        return this.profiles.remove(command.params.request.id, command.params.request.caller)
    }
}
