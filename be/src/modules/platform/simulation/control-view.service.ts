import { Injectable } from "@nestjs/common"
import type { SimulationDelivery, SimulationVendorView } from "./simulation.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogService, type LogPage, type LogQuery } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { OriginTable, SimulationHealth, StoredDelivery, VendorSummary } from "./simulation-runtime.contracts"
import type { SimulationOptions } from "./simulation.options"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"

/** A delivery without the bytes and the event the engine keeps for later tries. */
export const shownDelivery = (delivery: StoredDelivery): SimulationDelivery => ({
    id: delivery.id,
    vendor: delivery.vendor,
    type: delivery.type,
    url: delivery.url,
    state: delivery.state,
    attempts: delivery.attempts,
    nextAttemptAt: delivery.nextAttemptAt,
    scheduleIsPublished: delivery.scheduleIsPublished,
})

@Injectable()
/** What the control API reads. */
export class ControlViewService {
    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly origins: VendorOriginsService,
        private readonly log: SimulationLogService,
    ) {}

    /** Ready, and which version. */
    health(): Promise<SimulationHealth> {
        return Promise.resolve({ status: "ok", version: this.options.version })
    }

    /** Real host to local origin. */
    originTable(): Promise<OriginTable> {
        return Promise.resolve(this.origins.table())
    }

    /** Every vendor in short. */
    vendors(): Promise<Array<VendorSummary>> {
        return Promise.resolve(
            this.registry.all().map((vendor) => {
                const record = this.store.vendor(vendor.id)
                return {
                    id: vendor.id,
                    title: vendor.title,
                    origin: this.origins.of(vendor.id),
                    mode: record.mode,
                    retrySpeed: record.retrySpeed,
                    webhookUrl: record.settings.webhookUrl,
                }
            }),
        )
    }

    /** Everything about one vendor; secret settings are in clear, the screen hides them until asked. */
    vendor(id: string): Promise<SimulationVendorView> {
        return Promise.resolve().then(() => {
            const vendor = this.registry.get(id)
            const record = this.store.vendor(id)
            return {
                id: vendor.id,
                title: vendor.title,
                origin: this.origins.of(id),
                mode: record.mode,
                retrySpeed: record.retrySpeed,
                settings: record.settings,
                fields: vendor.settings,
                state: record.state,
                deliveries: record.deliveries.map((delivery) => shownDelivery(delivery)),
            }
        })
    }

    /** The lines of the log. */
    lines(query: LogQuery): Promise<LogPage> {
        return Promise.resolve(this.log.read(query))
    }
}
