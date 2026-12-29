import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationDelivery } from "@modules/platform/simulation"
import type { ReplayDeliveryRequest } from "./replay-delivery.contracts"

/** Sends a webhook again. */
export class ReplayDeliveryCommand extends Command<SimulationDelivery> {
    constructor(readonly params: PublicExecuteParams<ReplayDeliveryRequest>) {
        super()
    }
}
