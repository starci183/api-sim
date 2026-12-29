import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import type { ListProfilesRequest } from "./list-profiles.contracts"

/** Asks for every profile. */
export class ListProfilesQuery extends Query<ReadonlyArray<SimulationProfile>> {
    constructor(readonly params: PublicExecuteParams<ListProfilesRequest>) {
        super()
    }
}
