import { Controller, HttpCode, Post, Query, Req } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiBody, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { Request } from "express"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, type ControlWorldService } from "@modules/platform/simulation"
import { LoadWorldCommand } from "../../application/load-world.command"
import { WorldLoadRequest } from "./dto/world-query.request"
import { WorldRequest } from "./dto/world.request"
import { ErrorResponse } from "./dto/error.response"
import { WorldCheckResponse } from "./dto/world.response"

type WorldCheck = Awaited<ReturnType<ControlWorldService["load"]>>

@Controller("_sim/world")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Loads a world file whole, or only checks it. */
export class LoadWorldController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Loads a world file whole, or only checks it. */
    @Post()
    @HttpCode(200)
    @ApiOperation({ operationId: "control.loadWorld" })
    @ApiBody({ type: WorldRequest })
    @ApiOkResponse({ type: WorldCheckResponse })
    loadWorld(@Query() query: WorldLoadRequest, @Req() request: Request): Promise<WorldCheck> {
        return this.commandBus.execute(new LoadWorldCommand({ request: { file: request.body, isCheck: query.check } }))
    }
}
