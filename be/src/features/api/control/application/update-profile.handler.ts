import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { type ControlProfileService, InjectControlProfileService } from "@modules/platform/simulation"
import { UpdateProfileCommand } from "./update-profile.command"

@CommandHandler(UpdateProfileCommand)
/** Changes a profile. */
export class UpdateProfileHandler extends ICQRSHandler<UpdateProfileCommand, SimulationProfile> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlProfileService() private readonly profiles: ControlProfileService,
    ) {
        super(logger)
    }

    protected override process(command: UpdateProfileCommand): Promise<SimulationProfile> {
        const { id, input, caller } = command.params.request
        return this.profiles.update(id, input, caller)
    }
}
