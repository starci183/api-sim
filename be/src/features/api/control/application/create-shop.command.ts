import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlShopService } from "@modules/platform/simulation"
import type { CreateShopRequest } from "./create-shop.contracts"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

/** Adds a shop. */
export class CreateShopCommand extends Command<SimulationShop> {
    constructor(readonly params: PublicExecuteParams<CreateShopRequest>) {
        super()
    }
}
