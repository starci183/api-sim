import { Body, Controller, Param, Put, Query } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type SimulationVendorView } from "@modules/platform/simulation"
import { SetModeCommand } from "../../application/set-mode.command"
import { ModeRequest } from "./dto/mode.request"
import { ConnectionRequest } from "./dto/connection.request"
import { ErrorResponse } from "./dto/error.response"
import { VendorViewResponse } from "./dto/vendor-view.response"

@Controller("_sim/mode")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Sets the mode. */
export class SetModeController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Sets the mode. */
    @Put(":vendor")
    @KeyDoor("shop")
    @ApiOperation({ operationId: "control.setMode" })
    @ApiOkResponse({ type: VendorViewResponse })
    setMode(
        @Param("vendor") vendor: string,
        @Query() choice: ConnectionRequest,
        @Body() body: ModeRequest,
    ): Promise<SimulationVendorView> {
        return this.commandBus.execute(new SetModeCommand({ request: { vendor, change: body, choice } }))
    }
}
