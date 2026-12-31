import { Body, Controller, Param, Put, Query } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type SimulationVendorView } from "@modules/platform/simulation"
import { SetRetrySpeedCommand } from "../../application/set-retry-speed.command"
import { RetrySpeedRequest } from "./dto/retry-speed.request"
import { ConnectionRequest } from "./dto/connection.request"
import { ErrorResponse } from "./dto/error.response"
import { VendorViewResponse } from "./dto/vendor-view.response"

@Controller("_sim/retry-speed")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Sets the retry speed. */
export class SetRetrySpeedController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Sets the retry speed. */
    @Put(":vendor")
    @KeyDoor("shop")
    @ApiOperation({ operationId: "control.setRetrySpeed" })
    @ApiOkResponse({ type: VendorViewResponse })
    setRetrySpeed(
        @Param("vendor") vendor: string,
        @Query() choice: ConnectionRequest,
        @Body() body: RetrySpeedRequest,
    ): Promise<SimulationVendorView> {
        return this.commandBus.execute(new SetRetrySpeedCommand({ request: { vendor, speed: body.speed, choice } }))
    }
}
