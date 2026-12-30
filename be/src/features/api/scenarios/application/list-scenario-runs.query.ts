import { Query } from "@nestjs/cqrs"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ListScenarioRunsRequest } from "./list-scenario-runs.contracts"

/** The latest runs of one shop, or of all. */
export class ListScenarioRunsQuery extends Query<ReadonlyArray<ScenarioRunView>> {
    constructor(readonly params: PublicExecuteParams<ListScenarioRunsRequest>) {
        super()
    }
}
