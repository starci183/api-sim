import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor, type ControlViewService } from "@modules/platform/simulation"
import { ListOriginsQuery } from "../../application/list-origins.query"
import { OriginTableResponse } from "./dto/origin-table.response"
import { ErrorResponse } from "./dto/error.response"

type OriginTable = Awaited<ReturnType<ControlViewService["originTable"]>>

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Real host to local origin. */
export class ListOriginsController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Real host to local origin. */
    @Get("origins")
    @PersonDoor("none")
    @ApiOperation({ operationId: "control.listOrigins" })
    @ApiOkResponse({ type: OriginTableResponse })
    listOrigins(): Promise<OriginTable> {
        return this.queryBus.execute(new ListOriginsQuery({ request: {} }))
    }
}
