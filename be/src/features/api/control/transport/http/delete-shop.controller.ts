import { Controller, Delete, Param } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type Done } from "@modules/platform/simulation"
import { DeleteShopCommand } from "../../application/delete-shop.command"
import { ErrorResponse } from "./dto/error.response"
import { DoneResponse } from "./dto/done.response"

@Controller("_sim/shops")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Removes a shop with its data and keys; the last one stays. */
export class DeleteShopController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Removes a shop with its data and keys; the last one stays. */
    @Delete(":id")
    @KeyDoor("id")
    @ApiOperation({ operationId: "control.deleteShop" })
    @ApiOkResponse({ type: DoneResponse })
    deleteShop(@Param("id") id: string): Promise<Done> {
        return this.commandBus.execute(new DeleteShopCommand({ request: { id } }))
    }
}
