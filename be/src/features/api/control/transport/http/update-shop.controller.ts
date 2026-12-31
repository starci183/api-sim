import { Body, Controller, Param, Patch } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type ControlShopService } from "@modules/platform/simulation"
import { UpdateShopCommand } from "../../application/update-shop.command"
import { ShopRequest } from "./dto/shop.request"
import { ErrorResponse } from "./dto/error.response"
import { ShopResponse } from "./dto/shop.response"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

@Controller("_sim/shops")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Changes the given fields of a shop; one place changes no other. */
export class UpdateShopController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Changes the given fields of a shop; one place changes no other. */
    @Patch(":id")
    @KeyDoor("id")
    @ApiOperation({ operationId: "control.updateShop" })
    @ApiOkResponse({ type: ShopResponse })
    updateShop(@Param("id") id: string, @Body() body: ShopRequest): Promise<SimulationShop> {
        return this.commandBus.execute(new UpdateShopCommand({ request: { id, input: body } }))
    }
}
