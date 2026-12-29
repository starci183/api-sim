import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { Done } from "@modules/platform/simulation"
import type { ResetDataRequest } from "./reset-data.contracts"

/** Returns to the sample data. */
export class ResetDataCommand extends Command<Done> {
    constructor(readonly params: PublicExecuteParams<ResetDataRequest>) {
        super()
    }
}
