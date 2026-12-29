import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ClockView } from "@modules/platform/simulation"
import type { MoveClockRequest } from "./move-clock.contracts"

/** Moves the simulated clock. */
export class MoveClockCommand extends Command<ClockView> {
    constructor(readonly params: PublicExecuteParams<MoveClockRequest>) {
        super()
    }
}
