import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectQueryBus, type Principal } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor, type ControlViewer } from "@modules/platform/simulation"
import { ReadViewerQuery } from "../../application/read-viewer.query"
import { ErrorResponse } from "./dto/error.response"
import { ViewerResponse } from "./dto/viewer.response"

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** What the caller may do here. */
export class ReadViewerController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** What the caller may do here. */
    @Get("me")
    @PersonDoor("none")
    @ApiOperation({ operationId: "control.readViewer" })
    @ApiOkResponse({ type: ViewerResponse })
    readViewer(@CurrentPrincipal() principal: Principal): Promise<ControlViewer> {
        return this.queryBus.execute(new ReadViewerQuery({ request: { caller: principal } }))
    }
}
