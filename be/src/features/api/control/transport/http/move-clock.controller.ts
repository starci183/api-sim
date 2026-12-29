import { Body, Controller, HttpCode, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, type ControlSetupService } from "@modules/platform/simulation"
import { MoveClockCommand } from "../../application/move-clock.command"
import { ClockRequest } from "./dto/clock.request"
import { ErrorResponse } from "./dto/error.response"
import { ClockResponse } from "./dto/clock.response"

type ClockView = Awaited<ReturnType<ControlSetupService["move"]>>

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Moves the clock forward or back to the real time. */
export class MoveClockController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Moves the clock forward or back to the real time. */
    @Post("clock")
    @HttpCode(200)
    @ApiOperation({ operationId: "control.moveClock" })
    @ApiOkResponse({ type: ClockResponse })
    moveClock(@Body() body: ClockRequest): Promise<ClockView> {
        return this.commandBus.execute(new MoveClockCommand({ request: { move: body } }))
    }
}
