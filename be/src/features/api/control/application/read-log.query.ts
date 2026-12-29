import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlViewService } from "@modules/platform/simulation"
import type { ReadLogRequest } from "./read-log.contracts"

type LogPage = Awaited<ReturnType<ControlViewService["lines"]>>

/** Asks for lines of the log. */
export class ReadLogQuery extends Query<LogPage> {
    constructor(readonly params: PublicExecuteParams<ReadLogRequest>) {
        super()
    }
}
