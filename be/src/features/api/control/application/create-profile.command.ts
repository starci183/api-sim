import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import type { CreateProfileRequest } from "./create-profile.contracts"

/** Adds a profile. */
export class CreateProfileCommand extends Command<SimulationProfile> {
    constructor(readonly params: PublicExecuteParams<CreateProfileRequest>) {
        super()
    }
}
