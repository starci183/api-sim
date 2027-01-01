import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { type ControlProfileService, InjectControlProfileService } from "@modules/platform/simulation"
import { ListProfilesQuery } from "./list-profiles.query"

@QueryHandler(ListProfilesQuery)
/** Asks for every profile. */
export class ListProfilesHandler extends ICQRSHandler<ListProfilesQuery, ReadonlyArray<SimulationProfile>> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlProfileService() private readonly profiles: ControlProfileService,
    ) {
        super(logger)
    }

    protected override process(query: ListProfilesQuery): Promise<ReadonlyArray<SimulationProfile>> {
        return this.profiles.list(query.params.request.caller)
    }
}
