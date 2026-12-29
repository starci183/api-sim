import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationActionResult } from "@modules/platform/simulation-vendor"
import type { RunActionRequest } from "./run-action.contracts"

/** Runs an action of a vendor. */
export class RunActionCommand extends Command<SimulationActionResult> {
    constructor(readonly params: PublicExecuteParams<RunActionRequest>) {
        super()
    }
}
