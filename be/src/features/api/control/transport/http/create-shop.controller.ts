import { Body, Controller, HttpCode, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, type ControlShopService } from "@modules/platform/simulation"
import { CreateShopCommand } from "../../application/create-shop.command"
import { ShopRequest } from "./dto/shop.request"
import { ErrorResponse } from "./dto/error.response"
import { ShopResponse } from "./dto/shop.response"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

@Controller("_sim/shops")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Adds a shop with keys of its own at every vendor. */
export class CreateShopController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Adds a shop with keys of its own at every vendor. */
    @Post()
    @HttpCode(200)
    @ApiOperation({ operationId: "control.createShop" })
    @ApiOkResponse({ type: ShopResponse })
    createShop(@Body() body: ShopRequest): Promise<SimulationShop> {
        return this.commandBus.execute(new CreateShopCommand({ request: { input: body } }))
    }
}
