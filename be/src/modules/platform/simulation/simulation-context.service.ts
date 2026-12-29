import { Injectable } from "@nestjs/common"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { clockOwner, shopOfConnection } from "./connection.policy"
import type { SimulationContext } from "./simulation.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import { pictureUrl } from "./shop-picture.policy"
import { SimulationStoreService } from "./simulation-store.service"
import type { SimulationOptions } from "./simulation.options"
import { VendorOriginsService } from "./vendor-origin.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService } from "./webhook-sender.service"

@Injectable()
/** What the handlers and actions of one connection work with; settings and state are read at the moment of use. */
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

    /** The context of one connection of a vendor, the first shop's when none is named. */
    of(vendorId: string, connection: string = this.store.connection(vendorId)): SimulationContext<unknown> {
        const { store, clock, sender, hex, origins, probes } = this
        const record = store.vendor(vendorId, connection)
        const shopId = shopOfConnection(connection)
        return {
            connection,
            get shop() {
                return store.shop(shopId)
            },
            state: record.state,
            get settings() {
                return store.vendor(vendorId, connection).settings
            },
            get profiles() {
                return store.profiles()
            },
            now: () => clock.now(),
            realNow: () => clock.realNow(),
            randomHex: (length) => hex.of(length),
            nextNumber: (sequence, first) => {
                const { sequences } = store.vendor(vendorId, connection)
                const next = (sequences[sequence] ?? first) + 1
                sequences[sequence] = next
                store.touch()
                return next
            },
            emit: (event) => sender.emit(vendorId, event, connection),
            probe: (query) => probes.probe(vendorId, query, connection),
            screenUrl: (path) => this.screenUrl(path, shopId),
            origin: origins.of(vendorId),
            pictureUrl: (id) => pictureUrl(origins.of(vendorId), id),
            after: (delayMs, work) => {
                clock.schedule(
                    delayMs,
                    () => {
                        work(this.of(vendorId, connection))
                        store.touch()
                    },
                    clockOwner(vendorId, connection),
                )
            },
        }
    }

    /** A page the vendor sends a person to; it names the shop, so that it shows the one the app belongs to. */
    private screenUrl(path: string, shopId: string): string {
        const url = new URL(path, this.options.uiOrigin)
        if (this.store.shops()[0]?.id !== shopId) url.searchParams.set("shop", shopId)
        return url.toString()
    }
}
