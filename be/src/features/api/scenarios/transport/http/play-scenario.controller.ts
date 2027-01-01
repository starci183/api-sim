import { Body, Controller, HttpCode, Param, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor } from "@modules/platform/simulation"
import { PlayScenarioCommand } from "../../application/play-scenario.command"
import { ErrorResponse } from "./dto/error.response"
import { PlayScenarioRequest } from "./dto/play-scenario.request"
import { ScenarioRunResponse } from "./dto/scenario-run.response"

@Controller("_sim/scenarios")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Plays a story and answers its run at once. */
export class PlayScenarioController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Plays a story and answers its run at once. */
    @Post(":id/runs")
    @PersonDoor("body")
    @HttpCode(200)
    @ApiOperation({ operationId: "scenarios.play" })
    @ApiOkResponse({ type: ScenarioRunResponse })
    playScenario(@Param("id") id: string, @Body() body: PlayScenarioRequest): Promise<ScenarioRunView> {
        return this.commandBus.execute(new PlayScenarioCommand({ request: { ...body, scenario: id } }))
    }
}
