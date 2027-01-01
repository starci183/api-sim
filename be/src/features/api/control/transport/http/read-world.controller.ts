import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectQueryBus, type Principal } from "@modules/platform/cqrs"
import { ControlApi, type ControlWorldService } from "@modules/platform/simulation"
import { ReadWorldQuery } from "../../application/read-world.query"
import { WorldFileRequest } from "./dto/world-query.request"
import { ErrorResponse } from "./dto/error.response"
import { WorldFileResponse } from "./dto/world.response"

type WorldFile = Awaited<ReturnType<ControlWorldService["file"]>>

@Controller("_sim/world")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** The world as it stands, as a file that loads again. */
export class ReadWorldController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** The world as it stands, as a file that loads again. */
    @Get()
    @ApiOperation({ operationId: "control.readWorld" })
    @ApiOkResponse({ type: WorldFileResponse })
    readWorld(@Query() query: WorldFileRequest, @CurrentPrincipal() principal: Principal): Promise<WorldFile> {
        return this.queryBus.execute(new ReadWorldQuery({ request: { hasKeys: query.keys, caller: principal } }))
    }
}
