import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlSetupService, type Done, InjectControlSetupService } from "@modules/platform/simulation"
import { ResetDataCommand } from "./reset-data.command"

@CommandHandler(ResetDataCommand)
/** Returns to the sample data. */
export class ResetDataHandler extends ICQRSHandler<ResetDataCommand, Done> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
    ) {
        super(logger)
    }

    protected override process(command: ResetDataCommand): Promise<Done> {
        return this.setup.reset(command.params.request.vendor)
    }
}
