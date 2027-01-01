import { Controller, Delete, Param } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectCommandBus, type Principal } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor, type Done } from "@modules/platform/simulation"
import { DeleteProfileCommand } from "../../application/delete-profile.command"
import { ErrorResponse } from "./dto/error.response"
import { DoneResponse } from "./dto/done.response"

@Controller("_sim/profiles")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Removes a profile; one must remain. */
export class DeleteProfileController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Removes a profile; one must remain. */
    @Delete(":id")
    @PersonDoor("none")
    @ApiOperation({ operationId: "control.deleteProfile" })
    @ApiOkResponse({ type: DoneResponse })
    deleteProfile(@Param("id") id: string, @CurrentPrincipal() principal: Principal): Promise<Done> {
        return this.commandBus.execute(new DeleteProfileCommand({ request: { id, caller: principal } }))
    }
}
