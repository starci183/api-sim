import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { Done } from "@modules/platform/simulation"
import type { DeleteProfileRequest } from "./delete-profile.contracts"

/** Removes a profile. */
export class DeleteProfileCommand extends Command<Done> {
    constructor(readonly params: PublicExecuteParams<DeleteProfileRequest>) {
        super()
    }
}
