import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    type ControlSetupService,
    type SimulationVendorView,
    InjectControlSetupService,
} from "@modules/platform/simulation"
import { SetModeCommand } from "./set-mode.command"

@CommandHandler(SetModeCommand)
/** Sets the mode of a vendor. */
export class SetModeHandler extends ICQRSHandler<SetModeCommand, SimulationVendorView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
    ) {
        super(logger)
    }

    protected override process(command: SetModeCommand): Promise<SimulationVendorView> {
        return this.setup.mode(
            command.params.request.vendor,
            command.params.request.change,
            command.params.request.choice,
        )
    }
}
