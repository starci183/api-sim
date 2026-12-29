import { QueryHandler } from "@nestjs/cqrs"
import { InjectScenariosService, type ScenarioRunView, type ScenariosService } from "@modules/domain/scenarios"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { ListScenarioRunsQuery } from "./list-scenario-runs.query"

@QueryHandler(ListScenarioRunsQuery)
/** The latest runs of one shop, or of all. */
export class ListScenarioRunsHandler extends ICQRSHandler<ListScenarioRunsQuery, ReadonlyArray<ScenarioRunView>> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {
        super(logger)
    }

    protected override process(query: ListScenarioRunsQuery): Promise<ReadonlyArray<ScenarioRunView>> {
        return this.scenarios.recent(query.params.request.shop)
    }
}
