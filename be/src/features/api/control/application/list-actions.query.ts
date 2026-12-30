import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationActionForm } from "@modules/platform/simulation"
import type { ListActionsRequest } from "./list-actions.contracts"

/** Asks for every action of every vendor. */
export class ListActionsQuery extends Query<Array<SimulationActionForm>> {
    constructor(readonly params: PublicExecuteParams<ListActionsRequest>) {
        super()
    }
}
