import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { ScenarioView } from "@modules/domain/scenarios"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor } from "@modules/platform/simulation"
import { ListScenariosQuery } from "../../application/list-scenarios.query"
import { ErrorResponse } from "./dto/error.response"
import { ScenarioListRequest } from "./dto/scenario-list.request"
import { ScenarioResponse } from "./dto/scenario.response"

@Controller("_sim/scenarios")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** The stories of one vendor, or all. */
export class ListScenariosController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** The stories of one vendor, or all. */
    @Get()
    @PersonDoor("none")
    @ApiOperation({ operationId: "scenarios.list" })
    @ApiOkResponse({ type: [ScenarioResponse] })
    listScenarios(@Query() query: ScenarioListRequest): Promise<ReadonlyArray<ScenarioView>> {
        return this.queryBus.execute(new ListScenariosQuery({ request: { vendor: query.vendor } }))
    }
}
