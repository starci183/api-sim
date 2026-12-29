import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlWorldService, type Done, InjectControlWorldService } from "@modules/platform/simulation"
import { RestoreSampleCommand } from "./restore-sample.command"

@CommandHandler(RestoreSampleCommand)
/** Returns to the built-in sample. */
export class RestoreSampleHandler extends ICQRSHandler<RestoreSampleCommand, Done> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlWorldService() private readonly worlds: ControlWorldService,
    ) {
        super(logger)
    }

    protected override process(): Promise<Done> {
        return this.worlds.sample()
    }
}
