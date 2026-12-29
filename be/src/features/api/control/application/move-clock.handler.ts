import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlSetupService, InjectControlSetupService } from "@modules/platform/simulation"
import { MoveClockCommand } from "./move-clock.command"

type ClockView = Awaited<ReturnType<ControlSetupService["move"]>>

@CommandHandler(MoveClockCommand)
/** Moves the simulated clock. */
export class MoveClockHandler extends ICQRSHandler<MoveClockCommand, ClockView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
    ) {
        super(logger)
    }

    protected override process(command: MoveClockCommand): Promise<ClockView> {
        return this.setup.move(command.params.request.move)
    }
}
