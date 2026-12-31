import { Controller, HttpCode, Param, Post, Query, Req } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiBody, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { Request } from "express"
import { InjectCommandBus } from "@modules/platform/cqrs"
import type { SimulationActionResult } from "@modules/platform/simulation-vendor"
import { ControlApi, KeyDoor } from "@modules/platform/simulation"
import { RunActionCommand } from "../../application/run-action.command"
import { ActionRequest } from "./dto/action.request"
import { ConnectionRequest } from "./dto/connection.request"
import { ErrorResponse } from "./dto/error.response"
import { ActionResponse } from "./dto/action.response"

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Runs an action of a vendor; its body is checked by the action. */
export class RunActionController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Runs an action of a vendor; its body is checked by the action. */
    @Post(":vendor/:action")
    @KeyDoor("shop")
    @HttpCode(200)
    @ApiOperation({ operationId: "control.runAction" })
    @ApiBody({ type: ActionRequest })
    @ApiOkResponse({ type: ActionResponse })
    runAction(
        @Param("vendor") vendor: string,
        @Param("action") action: string,
        @Query() choice: ConnectionRequest,
        @Req() request: Request,
    ): Promise<SimulationActionResult> {
        return this.commandBus.execute(
            new RunActionCommand({ request: { vendor, action, input: request.body, choice } }),
        )
    }
}
