import { Controller, HttpCode, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi, type Done } from "@modules/platform/simulation"
import { RestoreSampleCommand } from "../../application/restore-sample.command"
import { ErrorResponse } from "./dto/error.response"
import { DoneResponse } from "./dto/done.response"

@Controller("_sim/world")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Forgets the loaded world and returns to the built-in shop and people. */
export class RestoreSampleController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Forgets the loaded world and returns to the built-in shop and people. */
    @Post("sample")
    @HttpCode(200)
    @ApiOperation({ operationId: "control.restoreSample" })
    @ApiOkResponse({ type: DoneResponse })
    restoreSample(): Promise<Done> {
        return this.commandBus.execute(new RestoreSampleCommand({ request: {} }))
    }
}
