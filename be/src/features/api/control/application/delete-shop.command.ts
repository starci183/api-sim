import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { Done } from "@modules/platform/simulation"
import type { DeleteShopRequest } from "./delete-shop.contracts"

/** Removes a shop. */
export class DeleteShopCommand extends Command<Done> {
    constructor(readonly params: PublicExecuteParams<DeleteShopRequest>) {
        super()
    }
}
