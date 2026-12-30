import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    type ControlSetupService,
    type SimulationVendorView,
    InjectControlSetupService,
} from "@modules/platform/simulation"
import { SetRetrySpeedCommand } from "./set-retry-speed.command"

@CommandHandler(SetRetrySpeedCommand)
/** Sets the retry speed of a vendor. */
export class SetRetrySpeedHandler extends ICQRSHandler<SetRetrySpeedCommand, SimulationVendorView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
    ) {
        super(logger)
    }

    protected override process(command: SetRetrySpeedCommand): Promise<SimulationVendorView> {
        return this.setup.retrySpeed(
            command.params.request.vendor,
            command.params.request.speed,
            command.params.request.choice,
        )
    }
}
