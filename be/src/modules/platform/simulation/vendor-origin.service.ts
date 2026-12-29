import { Injectable } from "@nestjs/common"
import { bracketed, vendorHost } from "./host-guard.policy"
import type { OriginTable } from "./simulation-runtime.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"
import { VendorRegistryService } from "./vendor-registry.service"

@Injectable()
/** The address of each vendor's own port, and the table that rewrites real hosts to it. */
export class VendorOriginsService {
    private readonly bound = new Map<string, number>()

    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        private readonly registry: VendorRegistryService,
    ) {}

    /** The port a vendor asks for; 0 when it takes a free one. */
    portFor(id: string): number {
        const base = this.options.vendorBasePort
        return base === 0 ? 0 : base + (this.registry.get(id).portOffset ?? 0)
    }

    /** Records the port a vendor got. */
    bind(id: string, port: number): void {
        this.bound.set(id, port)
    }

    /** `https://<vendor>.<domain>` behind an ingress, else `http://<public host>:<port>`; empty for a vendor without a port. */
    of(id: string): string {
        if (this.registry.get(id).portOffset === null) return ""
        const host = vendorHost(id, this.options.vendorDomain)
        if (host !== null) return `https://${host}`
        return `http://${bracketed(this.options.publicHost)}:${this.bound.get(id) ?? this.portFor(id)}`
    }

    /** `https://<real host>` to the origin that stands in for it. */
    table(): OriginTable {
        return Object.fromEntries(
            this.registry
                .all()
                .filter((vendor) => vendor.portOffset !== null)
                .flatMap((vendor) => vendor.realHosts.map((host) => [`https://${host}`, this.of(vendor.id)])),
        )
    }
}
