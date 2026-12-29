import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SimulationVendorView } from "@modules/platform/simulation"
import type { ReadVendorRequest } from "./read-vendor.contracts"

/** Asks for everything about one vendor. */
export class ReadVendorQuery extends Query<SimulationVendorView> {
    constructor(readonly params: PublicExecuteParams<ReadVendorRequest>) {
        super()
    }
}
