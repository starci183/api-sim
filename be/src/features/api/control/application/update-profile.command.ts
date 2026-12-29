import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import type { UpdateProfileRequest } from "./update-profile.contracts"

/** Changes a profile. */
export class UpdateProfileCommand extends Command<SimulationProfile> {
    constructor(readonly params: PublicExecuteParams<UpdateProfileRequest>) {
        super()
    }
}
