import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlWorldService } from "@modules/platform/simulation"
import type { ReadWorldRequest } from "./read-world.contracts"

type WorldFile = Awaited<ReturnType<ControlWorldService["file"]>>

/** Asks for the world as a file. */
export class ReadWorldQuery extends Query<WorldFile> {
    constructor(readonly params: PublicExecuteParams<ReadWorldRequest>) {
        super()
    }
}
