import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlViewService } from "@modules/platform/simulation"
import type { ListOriginsRequest } from "./list-origins.contracts"

type OriginTable = Awaited<ReturnType<ControlViewService["originTable"]>>

/** Asks for the origins table. */
export class ListOriginsQuery extends Query<OriginTable> {
    constructor(readonly params: PublicExecuteParams<ListOriginsRequest>) {
        super()
    }
}
