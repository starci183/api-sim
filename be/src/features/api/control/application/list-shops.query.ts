import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlShopService } from "@modules/platform/simulation"
import type { ListShopsRequest } from "./list-shops.contracts"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

/** Asks for the shops. */
export class ListShopsQuery extends Query<ReadonlyArray<SimulationShop>> {
    constructor(readonly params: PublicExecuteParams<ListShopsRequest>) {
        super()
    }
}
