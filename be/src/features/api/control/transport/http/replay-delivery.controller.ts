import { Controller, HttpCode, Param, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type SimulationDelivery } from "@modules/platform/simulation"
import { ReplayDeliveryCommand } from "../../application/replay-delivery.command"
import { ErrorResponse } from "./dto/error.response"
import { DeliveryResponse } from "./dto/delivery.response"

@Controller("_sim/deliveries")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Sends a webhook again now. */
export class ReplayDeliveryController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Sends a webhook again now. */
    @Post(":id/replay")
    @KeyDoor("delivery")
    @HttpCode(200)
    @ApiOperation({ operationId: "control.replayDelivery" })
    @ApiOkResponse({ type: DeliveryResponse })
    replayDelivery(@Param("id") id: string): Promise<SimulationDelivery> {
        return this.commandBus.execute(new ReplayDeliveryCommand({ request: { id } }))
    }
}
