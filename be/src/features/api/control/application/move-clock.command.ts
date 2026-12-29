import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlSetupService } from "@modules/platform/simulation"
import type { MoveClockRequest } from "./move-clock.contracts"

type ClockView = Awaited<ReturnType<ControlSetupService["move"]>>

/** Moves the simulated clock. */
export class MoveClockCommand extends Command<ClockView> {
    constructor(readonly params: PublicExecuteParams<MoveClockRequest>) {
        super()
    }
}
