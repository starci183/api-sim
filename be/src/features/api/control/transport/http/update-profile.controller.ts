import { Body, Controller, Param, Patch } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectCommandBus } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { ControlApi } from "@modules/platform/simulation"
import { UpdateProfileCommand } from "../../application/update-profile.command"
import { ProfileRequest } from "./dto/profile.request"
import { ErrorResponse } from "./dto/error.response"
import { ProfileResponse } from "./dto/profile.response"

@Controller("_sim/profiles")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Changes the given fields of a profile. */
export class UpdateProfileController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Changes the given fields of a profile. */
    @Patch(":id")
    @ApiOperation({ operationId: "control.updateProfile" })
    @ApiOkResponse({ type: ProfileResponse })
    updateProfile(@Param("id") id: string, @Body() body: ProfileRequest): Promise<SimulationProfile> {
        return this.commandBus.execute(new UpdateProfileCommand({ request: { id, input: body } }))
    }
}
