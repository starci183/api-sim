import { Controller, Param, Put, Query, Req } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiBody, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { Request } from "express"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type SimulationVendorView } from "@modules/platform/simulation"
import { SetAppCommand } from "../../application/set-app.command"
import { SetAppRequest } from "./dto/set-app.request"
import { ConnectionRequest } from "./dto/connection.request"
import { ErrorResponse } from "./dto/error.response"
import { VendorViewResponse } from "./dto/vendor-view.response"

@Controller("_sim/app")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Sets the webhook address and settings. */
export class SetAppController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Sets the webhook address and settings. */
    @Put(":vendor")
    @KeyDoor("shop")
    @ApiOperation({ operationId: "control.setApp" })
    @ApiBody({ type: SetAppRequest })
    @ApiOkResponse({ type: VendorViewResponse })
    setApp(
        @Param("vendor") vendor: string,
        @Query() choice: ConnectionRequest,
        @Req() request: Request,
    ): Promise<SimulationVendorView> {
        return this.commandBus.execute(new SetAppCommand({ request: { vendor, change: request.body, choice } }))
    }
}
