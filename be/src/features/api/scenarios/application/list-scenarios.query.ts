import { Query } from "@nestjs/cqrs"
import type { ScenarioView } from "@modules/domain/scenarios"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ListScenariosRequest } from "./list-scenarios.contracts"

/** The stories of one vendor, or all. */
export class ListScenariosQuery extends Query<ReadonlyArray<ScenarioView>> {
    constructor(readonly params: PublicExecuteParams<ListScenariosRequest>) {
        super()
    }
}
