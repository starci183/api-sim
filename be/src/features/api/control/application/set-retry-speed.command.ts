import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationVendorView } from "@modules/platform/simulation"
import type { SetRetrySpeedRequest } from "./set-retry-speed.contracts"

/** Sets the retry speed of a vendor. */
export class SetRetrySpeedCommand extends Command<SimulationVendorView> {
    constructor(readonly params: PublicExecuteParams<SetRetrySpeedRequest>) {
        super()
    }
}
