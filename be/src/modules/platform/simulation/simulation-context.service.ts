import { Injectable } from "@nestjs/common"
import { InjectSimActivity, type SimActivityService } from "@modules/platform/sim-activity"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { clockOwner, shopOfConnection } from "./connection.policy"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { InjectSimulationOptions } from "./simulation.decorators"
import { pictureUrl } from "./shop-picture.policy"
import { ShopPicturesService } from "./shop-picture.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { SimulationOptions } from "./simulation.options"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorWaitsService } from "./vendor-wait.service"
import { VendorWebhooksService } from "./vendor-webhook.service"

@Injectable()
/** What the handlers and actions of one connection work with; settings and state are read at the moment of use. */
export class SimulationContextsService {
    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        private readonly store: SimulationStoreService,
        private readonly clock: SimulatedClockService,
        private readonly hex: RandomHexService,
        private readonly origins: VendorOriginsService,
        private readonly webhooks: VendorWebhooksService,
        private readonly waits: VendorWaitsService,
        private readonly pictures: ShopPicturesService,
        @InjectSimActivity() private readonly activity: SimActivityService,
    ) {
        webhooks.useContexts((vendorId, connection) => this.of(vendorId, connection))
    }

    /** The context of one connection of a vendor, the first shop's when none is named. */
    of(vendorId: string, connection: string = this.store.connection(vendorId)): SimulationContext<unknown> {
        const { store, clock, hex, origins, webhooks, waits } = this
        const record = store.vendor(vendorId, connection)
        const shopId = shopOfConnection(connection)
        return {
            connection,
            get shop() {
                return store.shop(shopId)
            },
            get place() {
                return store.place(vendorId, shopId)
            },
            state: record.state,
            get settings() {
                return store.vendor(vendorId, connection).settings
            },
            get profiles() {
                return store.peopleOf(shopId)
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
            emit: (event) => webhooks.emit(vendorId, event, connection),
            pointWebhook: (target) => webhooks.point(vendorId, target, connection),
            checkWebhookUrl: (url) => webhooks.refusal(url),
            dropRetries: () => webhooks.dropRetries(vendorId, connection),
            recordCall: (line) => webhooks.recordCall(vendorId, line, connection),
            waitFor: async (timeoutMs, resume) => {
                const isWoken = await waits.wait(clockOwner(vendorId, connection), timeoutMs)
                return resume(this.of(vendorId, connection), !isWoken)
            },
            wake: () => waits.wake(clockOwner(vendorId, connection)),
            probe: (query) => webhooks.probe(vendorId, query, connection),
            screenUrl: (path) => this.screenUrl(path, shopId),
            origin: origins.of(vendorId),
            pictureUrl: (id) => pictureUrl(origins.of(vendorId), id),
            pictureBytes: async (id) => (await this.pictures.find(id))?.bytes ?? null,
            after: (delayMs, work) => {
                clock.schedule(
                    delayMs,
                    () => {
                        work(this.of(vendorId, connection))
                        store.touch()
                        this.activity.publish({
                            type: "state",
                            vendor: vendorId,
                            shop: shopId,
                            what: "later",
                            id: null,
                        })
                    },
                    clockOwner(vendorId, connection),
                )
            },
        }
    }

    /** A page the vendor sends a person to; it names the shop, so that it shows the one the app belongs to. */
    private screenUrl(path: string, shopId: string): string {
        const url = new URL(path, this.options.uiOrigin)
        const first = this.store.shops()[0]
        if (first?.id !== shopId || first.ownerId !== undefined) url.searchParams.set("shop", shopId)
        return url.toString()
    }
}
