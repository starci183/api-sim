import { Injectable } from "@nestjs/common"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import type { SimulationContext } from "./simulation.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationStoreService } from "./simulation-store.service"
import type { SimulationOptions } from "./simulation.options"
import { VendorOriginsService } from "./vendor-origin.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService } from "./webhook-sender.service"

@Injectable()
/** What the handlers and actions of one vendor work with; settings and state are read at the moment of use. */
export class SimulationContextsService {
    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        private readonly store: SimulationStoreService,
        private readonly clock: SimulatedClockService,
        private readonly sender: WebhookSenderService,
        private readonly hex: RandomHexService,
        private readonly origins: VendorOriginsService,
        private readonly probes: WebhookProbeService,
    ) {}

    /** The context of one vendor. */
    of(vendorId: string): SimulationContext<unknown> {
        const { store, clock, sender, hex, options, origins, probes } = this
        const record = store.vendor(vendorId)
        return {
            state: record.state,
            get settings() {
                return store.vendor(vendorId).settings
            },
            get profiles() {
                return store.profiles()
            },
            now: () => clock.now(),
            realNow: () => clock.realNow(),
            randomHex: (length) => hex.of(length),
            nextNumber: (sequence, first) => {
                const { sequences } = store.vendor(vendorId)
                const next = (sequences[sequence] ?? first) + 1
                sequences[sequence] = next
                store.touch()
                return next
            },
            emit: (event) => sender.emit(vendorId, event),
            probe: (query) => probes.probe(vendorId, query),
            screenUrl: (path) => new URL(path, options.uiOrigin).toString(),
            origin: origins.of(vendorId),
            after: (delayMs, work) => {
                clock.schedule(
                    delayMs,
                    () => {
                        work(this.of(vendorId))
                        store.touch()
                    },
                    vendorId,
                )
            },
        }
    }
}
