import { Controller, Delete, Param } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi } from "@modules/platform/simulation"
import { StopScenarioRunCommand } from "../../application/stop-scenario-run.command"
import { ErrorResponse } from "./dto/error.response"
import { ScenarioRunResponse } from "./dto/scenario-run.response"

@Controller("_sim/scenarios")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Stops a run where it is; what it did at the vendor stays. */
export class StopScenarioRunController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Stops a run where it is; what it did at the vendor stays. */
    @Delete("runs/:run")
    @ApiOperation({ operationId: "scenarios.stopRun" })
    @ApiOkResponse({ type: ScenarioRunResponse })
    stopScenarioRun(@Param("run") run: string): Promise<ScenarioRunView> {
        return this.commandBus.execute(new StopScenarioRunCommand({ request: { run } }))
    }
}
