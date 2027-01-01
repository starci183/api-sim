import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor, type ControlSetupService } from "@modules/platform/simulation"
import { ReadClockQuery } from "../../application/read-clock.query"
import { ErrorResponse } from "./dto/error.response"
import { ClockResponse } from "./dto/clock.response"

type ClockView = Awaited<ReturnType<ControlSetupService["move"]>>

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** The simulated time. */
export class ReadClockController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** The simulated time. */
    @Get("clock")
    @PersonDoor("none")
    @ApiOperation({ operationId: "control.readClock" })
    @ApiOkResponse({ type: ClockResponse })
    readClock(): Promise<ClockView> {
        return this.queryBus.execute(new ReadClockQuery({ request: {} }))
    }
}
