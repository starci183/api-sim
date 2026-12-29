import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlShopService } from "@modules/platform/simulation"
import type { UpdateShopRequest } from "./update-shop.contracts"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

/** Changes a shop. */
export class UpdateShopCommand extends Command<SimulationShop> {
    constructor(readonly params: PublicExecuteParams<UpdateShopRequest>) {
        super()
    }
}
