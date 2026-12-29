import { Command } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationVendorView } from "@modules/platform/simulation"
import type { SetModeRequest } from "./set-mode.contracts"

/** Sets the mode of a vendor. */
export class SetModeCommand extends Command<SimulationVendorView> {
    constructor(readonly params: PublicExecuteParams<SetModeRequest>) {
        super()
    }
}
