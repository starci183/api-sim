import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { Done } from "@modules/platform/simulation"
import type { RestoreSampleRequest } from "./restore-sample.contracts"

/** Returns to the built-in sample. */
export class RestoreSampleCommand extends Command<Done> {
    constructor(readonly params: PublicExecuteParams<RestoreSampleRequest>) {
        super()
    }
}
