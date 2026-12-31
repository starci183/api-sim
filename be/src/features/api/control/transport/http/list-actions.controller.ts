import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type SimulationActionForm } from "@modules/platform/simulation"
import { ListActionsQuery } from "../../application/list-actions.query"
import { ActionFormResponse } from "./dto/action-form.response"
import { ErrorResponse } from "./dto/error.response"

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Every action of every vendor. */
export class ListActionsController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Every action with its path, input schema and example. */
    @Get("actions")
    @KeyDoor("none")
    @ApiOperation({ operationId: "control.listActions" })
    @ApiOkResponse({ type: [ActionFormResponse] })
    listActions(): Promise<Array<SimulationActionForm>> {
        return this.queryBus.execute(new ListActionsQuery({ request: {} }))
    }
}
