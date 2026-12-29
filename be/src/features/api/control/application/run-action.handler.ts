import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import type { SimulationActionResult } from "@modules/platform/simulation-vendor"
import { type ControlActionService, InjectControlActionService } from "@modules/platform/simulation"
import { RunActionCommand } from "./run-action.command"

@CommandHandler(RunActionCommand)
/** Runs an action of a vendor. */
export class RunActionHandler extends ICQRSHandler<RunActionCommand, SimulationActionResult> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlActionService() private readonly actions: ControlActionService,
    ) {
        super(logger)
    }

    protected override process(command: RunActionCommand): Promise<SimulationActionResult> {
        return this.actions.run(
            command.params.request.vendor,
            command.params.request.action,
            command.params.request.input,
            command.params.request.choice,
        )
    }
}
