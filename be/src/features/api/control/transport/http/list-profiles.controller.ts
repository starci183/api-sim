import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectQueryBus, type Principal } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { ControlApi, PersonDoor } from "@modules/platform/simulation"
import { ListProfilesQuery } from "../../application/list-profiles.query"
import { ErrorResponse } from "./dto/error.response"
import { ProfileResponse } from "./dto/profile.response"

@Controller("_sim/profiles")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** The people the caller may play. */
export class ListProfilesController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** The people the caller may play. */
    @Get()
    @PersonDoor("none")
    @ApiOperation({ operationId: "control.listProfiles" })
    @ApiOkResponse({ type: [ProfileResponse] })
    listProfiles(@CurrentPrincipal() principal: Principal): Promise<ReadonlyArray<SimulationProfile>> {
        return this.queryBus.execute(new ListProfilesQuery({ request: { caller: principal } }))
    }
}
