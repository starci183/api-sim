import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    type ControlProfileService,
    type SimulationProfile,
    InjectControlProfileService,
} from "@modules/platform/simulation"
import { CreateProfileCommand } from "./create-profile.command"

@CommandHandler(CreateProfileCommand)
/** Adds a profile. */
export class CreateProfileHandler extends ICQRSHandler<CreateProfileCommand, SimulationProfile> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlProfileService() private readonly profiles: ControlProfileService,
    ) {
        super(logger)
    }

    protected override process(command: CreateProfileCommand): Promise<SimulationProfile> {
        return this.profiles.create(command.params.request.input)
    }
}
