import { Body, Controller, HttpCode, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor, type Done } from "@modules/platform/simulation"
import { ResetDataCommand } from "../../application/reset-data.command"
import { ControlResetRequest } from "./dto/reset.request"
import { ErrorResponse } from "./dto/error.response"
import { DoneResponse } from "./dto/done.response"

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Returns one vendor, one shop, or everything to the loaded world or the sample data. */
export class ResetDataController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Returns one vendor, or everything, to the sample data. */
    @Post("reset")
    @PersonDoor("body")
    @HttpCode(200)
    @ApiOperation({ operationId: "control.resetData" })
    @ApiOkResponse({ type: DoneResponse })
    resetData(@Body() body: ControlResetRequest): Promise<Done> {
        return this.commandBus.execute(new ResetDataCommand({ request: { vendor: body.vendor, shop: body.shop } }))
    }
}
