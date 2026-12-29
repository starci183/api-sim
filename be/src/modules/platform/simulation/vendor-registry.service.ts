import { Injectable } from "@nestjs/common"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { InjectSimulationOptions } from "./simulation.decorators"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { SimulationOptions } from "./simulation.options"

@Injectable()
/** The vendors of this process. Two vendors with one id or one port stop the boot. */
export class VendorRegistryService {
    private readonly vendors: ReadonlyArray<SimulationVendor>

    constructor(@InjectSimulationOptions() options: SimulationOptions) {
        this.vendors = options.vendors
        const ids = new Set(this.vendors.map((vendor) => vendor.id))
        const offsets = this.vendors.flatMap(({ portOffset }) => (portOffset === null ? [] : [portOffset]))
        if (ids.size !== this.vendors.length || new Set(offsets).size !== offsets.length)
            throw new SimulationError({
                code: SimulationErrorCode.VendorClash,
                params: { message: "Two vendors share an id or a port offset." },
            })
    }

    /** Every vendor, in the order they were handed in. */
    all(): ReadonlyArray<SimulationVendor> {
        return this.vendors
    }

    /** The vendor with this id, or a not-found error. */
    get(id: string): SimulationVendor {
        const vendor = this.vendors.find((candidate) => candidate.id === id)
        if (!vendor)
            throw new SimulationError({ code: SimulationErrorCode.NotFound, params: { message: `No vendor "${id}".` } })
        return vendor
    }

    /** The real hosts of all vendors. */
    realHosts(): Array<string> {
        return this.vendors.flatMap((vendor) => vendor.realHosts)
    }
}
