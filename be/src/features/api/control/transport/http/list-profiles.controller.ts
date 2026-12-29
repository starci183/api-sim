import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { ControlApi } from "@modules/platform/simulation"
import { ListProfilesQuery } from "../../application/list-profiles.query"
import { ErrorResponse } from "./dto/error.response"
import { ProfileResponse } from "./dto/profile.response"

@Controller("_sim/profiles")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Every profile. */
export class ListProfilesController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Every profile. */
    @Get()
    @ApiOperation({ operationId: "control.listProfiles" })
    @ApiOkResponse({ type: [ProfileResponse] })
    listProfiles(): Promise<ReadonlyArray<SimulationProfile>> {
        return this.queryBus.execute(new ListProfilesQuery({ request: {} }))
    }
}
