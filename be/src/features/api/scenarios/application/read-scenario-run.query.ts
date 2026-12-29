import { Query } from "@nestjs/cqrs"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ReadScenarioRunRequest } from "./read-scenario-run.contracts"

/** One run with every step so far. */
export class ReadScenarioRunQuery extends Query<ScenarioRunView> {
    constructor(readonly params: PublicExecuteParams<ReadScenarioRunRequest>) {
        super()
    }
}
