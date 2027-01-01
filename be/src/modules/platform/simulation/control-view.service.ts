import { Injectable } from "@nestjs/common"
import { partOfConnection, partsOf, shopOfConnection } from "./connection.policy"
import type {
    SimulationActionDescription,
    SimulationActionForm,
    SimulationDelivery,
    SimulationVendorView,
} from "./simulation-view.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogService, type LogPage, type LogQuery } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type {
    ConnectionChoice,
    OriginTable,
    SimulationHealth,
    StoredDelivery,
    VendorSummary,
} from "./simulation-runtime.contracts"
import type { SimulationOptions } from "./simulation.options"
import { VendorOriginsService } from "./vendor-origin.service"
import { traitsOf } from "./vendor-traits.policy"
import { VendorRegistryService } from "./vendor-registry.service"

/** The retries still to come: those the schedule has not scheduled yet, and the planned one while it waits. */
const retriesLeftOf = (delivery: StoredDelivery, delays: ReadonlyArray<number>): number => {
    if (delivery.state === "delivered" || delivery.state === "failed") return 0
    const planned = delivery.nextAttemptAt === null ? 0 : 1
    return Math.max(0, delays.length - delivery.retries) + planned
}

/**
 * A delivery without the bytes and the event the engine keeps for later tries; `delays` is the vendor's retry schedule and `mask` hides
 * the secrets in its address.
 */
export const shownDelivery = (
    delivery: StoredDelivery,
    delays: ReadonlyArray<number>,
    mask: (text: string) => string,
): SimulationDelivery => ({
    id: delivery.id,
    vendor: delivery.vendor,
    shop: shopOfConnection(delivery.connection),
    type: delivery.type,
    url: mask(delivery.url),
    state: delivery.state,
    attempts: delivery.attempts,
    nextAttemptAt: delivery.nextAttemptAt,
    scheduleIsPublished: delivery.scheduleIsPublished,
    retriesLeft: retriesLeftOf(delivery, delays),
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

    /** Every vendor in short, as one shop is connected there; the first shop when none is named. */
    vendors(shop?: string): Promise<Array<VendorSummary>> {
        return Promise.resolve().then(() =>
            this.registry.all().map((vendor) => {
                const connection = this.store.connection(vendor.id, { shop })
                const record = this.store.vendor(vendor.id, connection)
                return {
                    id: vendor.id,
                    shop: shopOfConnection(connection),
                    title: vendor.title,
                    ...traitsOf(vendor),
                    origin: this.origins.of(vendor.id),
                    mode: record.mode,
                    retrySpeed: record.retrySpeed,
                    webhookUrl: record.settings.webhookUrl,
                }
            }),
        )
    }

    /** Everything about one connection of a vendor; secret settings are in clear, the screen hides them until asked. */
    vendor(id: string, choice: ConnectionChoice = {}): Promise<SimulationVendorView> {
        return Promise.resolve().then(() => {
            const vendor = this.registry.get(id)
            const connection = this.store.connection(id, choice)
            const record = this.store.vendor(id, connection)
            const shop = this.store.shop(shopOfConnection(connection))
            // A part is named by the bank account that leads to it, which is what a caller sends.
            const accountOf = (part: string): string =>
                vendor.parts ? (shop.bankAccounts.find((account) => account.connection === part)?.id ?? "") : ""
            return {
                id: vendor.id,
                shop: shop.id,
                accounts: partsOf(vendor, shop).map((part) => accountOf(part)),
                account: accountOf(partOfConnection(connection)),
                title: vendor.title,
                ...traitsOf(vendor),
                origin: this.origins.of(id),
                mode: record.mode,
                retrySpeed: record.retrySpeed,
                settings: record.settings,
                fields: vendor.settings,
                state: record.state,
                deliveries: record.deliveries.map((delivery) =>
                    shownDelivery(delivery, vendor.webhook?.retryDelaysMs ?? [], (text) =>
                        this.log.mask(text, shop.id),
                    ),
                ),
            }
        })
    }

    /** Every action as a screen draws its form: the catalog of `actions` without its words. */
    forms(): Promise<Array<SimulationActionForm>> {
        return this.actions().then((actions) =>
            actions.map(({ id, vendor, method, path, query, input, example }) => ({
                id,
                vendor,
                method,
                path,
                query,
                input,
                example,
            })),
        )
    }

    /** The actions of one vendor, or of all, with their input as JSON Schema: the one catalog of the control API and MCP. */
    actions(vendorId?: string): Promise<Array<SimulationActionDescription>> {
        return Promise.resolve().then(() => {
            const vendors = vendorId === undefined ? this.registry.all() : [this.registry.get(vendorId)]
            return vendors.flatMap((vendor) =>
                vendor.actions.map((action) => ({
                    id: `${vendor.id}.${action.name}`,
                    vendor: vendor.id,
                    method: "POST" as const,
                    path: `/_sim/${vendor.id}/${action.name}`,
                    query: vendor.parts ? ["shop", "account"] : ["shop"],
                    action: action.name,
                    summary: action.summary,
                    input: action.input.toJSONSchema({ io: "input" }),
                    example: action.example,
                })),
            )
        })
    }

    /** The lines of the log. */
    lines(query: LogQuery): Promise<LogPage> {
        return Promise.resolve(this.log.read(query))
    }
}
