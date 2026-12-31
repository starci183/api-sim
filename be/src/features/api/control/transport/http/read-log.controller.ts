import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type ControlViewService } from "@modules/platform/simulation"
import { ReadLogQuery } from "../../application/read-log.query"
import { LogRequest } from "./dto/log.request"
import { ErrorResponse } from "./dto/error.response"
import { LogResponse } from "./dto/log.response"

type LogPage = Awaited<ReturnType<ControlViewService["lines"]>>

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Lines of the log. */
export class ReadLogController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Lines of the log. */
    @Get("log")
    @KeyDoor("shop")
    @ApiOperation({ operationId: "control.readLog" })
    @ApiOkResponse({ type: LogResponse })
    readLog(@Query() query: LogRequest): Promise<LogPage> {
        return this.queryBus.execute(new ReadLogQuery({ request: { filter: query } }))
    }
}
