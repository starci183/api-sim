import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor } from "@modules/platform/simulation"
import { ListScenarioRunsQuery } from "../../application/list-scenario-runs.query"
import { ErrorResponse } from "./dto/error.response"
import { ScenarioRunListRequest } from "./dto/scenario-run-list.request"
import { ScenarioRunResponse } from "./dto/scenario-run.response"

@Controller("_sim/scenarios")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** The latest runs of one shop or of all, the newest first. */
export class ListScenarioRunsController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** The latest runs of one shop or of all, the newest first. */
    @Get("runs")
    @PersonDoor("shop")
    @ApiOperation({ operationId: "scenarios.listRuns" })
    @ApiOkResponse({ type: [ScenarioRunResponse] })
    listScenarioRuns(@Query() query: ScenarioRunListRequest): Promise<ReadonlyArray<ScenarioRunView>> {
        return this.queryBus.execute(new ListScenarioRunsQuery({ request: { shop: query.shop } }))
    }
}
