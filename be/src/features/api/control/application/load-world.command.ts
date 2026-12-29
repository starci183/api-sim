import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlWorldService } from "@modules/platform/simulation"
import type { LoadWorldRequest } from "./load-world.contracts"

type WorldCheck = Awaited<ReturnType<ControlWorldService["load"]>>

/** Puts the world of a file in place of this one. */
export class LoadWorldCommand extends Command<WorldCheck> {
    constructor(readonly params: PublicExecuteParams<LoadWorldRequest>) {
        super()
    }
}
