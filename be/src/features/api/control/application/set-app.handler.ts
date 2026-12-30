import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    type ControlSetupService,
    type SimulationVendorView,
    InjectControlSetupService,
} from "@modules/platform/simulation"
import { SetAppCommand } from "./set-app.command"

@CommandHandler(SetAppCommand)
/** Sets the webhook address and settings of a vendor. */
export class SetAppHandler extends ICQRSHandler<SetAppCommand, SimulationVendorView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
    ) {
        super(logger)
    }

    protected override process(command: SetAppCommand): Promise<SimulationVendorView> {
        return this.setup.app(
            command.params.request.vendor,
            command.params.request.change,
            command.params.request.choice,
        )
    }
}
