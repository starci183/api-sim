import { Controller, Get, Param } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi } from "@modules/platform/simulation"
import { ReadScenarioRunQuery } from "../../application/read-scenario-run.query"
import { ErrorResponse } from "./dto/error.response"
import { ScenarioRunResponse } from "./dto/scenario-run.response"

@Controller("_sim/scenarios")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** One run with every step so far. */
export class ReadScenarioRunController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** One run with every step so far. */
    @Get("runs/:run")
    @ApiOperation({ operationId: "scenarios.readRun" })
    @ApiOkResponse({ type: ScenarioRunResponse })
    readScenarioRun(@Param("run") run: string): Promise<ScenarioRunView> {
        return this.queryBus.execute(new ReadScenarioRunQuery({ request: { run } }))
    }
}
