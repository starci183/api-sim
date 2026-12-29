import { Command } from "@nestjs/cqrs"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { StopScenarioRunRequest } from "./stop-scenario-run.contracts"

/** Stops a run where it is. */
export class StopScenarioRunCommand extends Command<ScenarioRunView> {
    constructor(readonly params: PublicExecuteParams<StopScenarioRunRequest>) {
        super()
    }
}
