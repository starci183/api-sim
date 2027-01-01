import { Body, Controller, HttpCode, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectCommandBus, type Principal } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { ControlApi, PersonDoor } from "@modules/platform/simulation"
import { CreateProfileCommand } from "../../application/create-profile.command"
import { ProfileRequest } from "./dto/profile.request"
import { ErrorResponse } from "./dto/error.response"
import { ProfileResponse } from "./dto/profile.response"

@Controller("_sim/profiles")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Adds a profile. */
export class CreateProfileController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Adds a profile. */
    @Post()
    @PersonDoor("none")
    @HttpCode(200)
    @ApiOperation({ operationId: "control.createProfile" })
    @ApiOkResponse({ type: ProfileResponse })
    createProfile(@Body() body: ProfileRequest, @CurrentPrincipal() principal: Principal): Promise<SimulationProfile> {
        return this.commandBus.execute(new CreateProfileCommand({ request: { input: body, caller: principal } }))
    }
}
