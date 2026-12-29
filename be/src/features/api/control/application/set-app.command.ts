import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationVendorView } from "@modules/platform/simulation"
import type { SetAppRequest } from "./set-app.contracts"

/** Sets the webhook address and settings of a vendor. */
export class SetAppCommand extends Command<SimulationVendorView> {
    constructor(readonly params: PublicExecuteParams<SetAppRequest>) {
        super()
    }
}
