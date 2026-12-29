import { QueryHandler } from "@nestjs/cqrs"
import { InjectScenariosService, type ScenarioRunView, type ScenariosService } from "@modules/domain/scenarios"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { ReadScenarioRunQuery } from "./read-scenario-run.query"

@QueryHandler(ReadScenarioRunQuery)
/** One run with every step so far. */
export class ReadScenarioRunHandler extends ICQRSHandler<ReadScenarioRunQuery, ScenarioRunView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {
        super(logger)
    }

    protected override process(query: ReadScenarioRunQuery): Promise<ScenarioRunView> {
        return this.scenarios.run(query.params.request.run)
    }
}
