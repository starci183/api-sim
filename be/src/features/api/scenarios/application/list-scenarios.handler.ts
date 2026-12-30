import { QueryHandler } from "@nestjs/cqrs"
import { InjectScenariosService, type ScenarioView, type ScenariosService } from "@modules/domain/scenarios"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { ListScenariosQuery } from "./list-scenarios.query"

@QueryHandler(ListScenariosQuery)
/** The stories of one vendor, or all. */
export class ListScenariosHandler extends ICQRSHandler<ListScenariosQuery, ReadonlyArray<ScenarioView>> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {
        super(logger)
    }

    protected override process(query: ListScenariosQuery): Promise<ReadonlyArray<ScenarioView>> {
        return this.scenarios.list(query.params.request.vendor)
    }
}
