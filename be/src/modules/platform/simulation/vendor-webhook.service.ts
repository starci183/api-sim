import { Injectable } from "@nestjs/common"
import { shopOfConnection } from "./connection.policy"
import type {
    SimulationAppSettings,
    SimulationCallLine,
    SimulationDeliveryId,
    SimulationEvent,
    SimulationProbe,
    SimulationProbeQuery,
    SimulationRefusal,
} from "@modules/platform/simulation-vendor"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { WebhookAddressService } from "./webhook-address.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService, type ContextOf } from "./webhook-sender.service"

@Injectable()
/** What one connection of a vendor does with the webhooks of its app: send one, check the address, and point them elsewhere when its API can. */
export class VendorWebhooksService {
    constructor(
        private readonly store: SimulationStoreService,
        private readonly address: WebhookAddressService,
        private readonly sender: WebhookSenderService,
        private readonly probes: WebhookProbeService,
        private readonly log: SimulationLogService,
    ) {}

    /** Takes the maker of the contexts a vendor hears of its webhooks with. */
    useContexts(contextOf: ContextOf): void {
        this.sender.useContexts(contextOf)
    }

    /** Queues a webhook. */
    emit(vendorId: string, event: SimulationEvent, connection: string): SimulationDeliveryId {
        return this.sender.emit(vendorId, event, connection)
    }

    /** Calls the app's address once with these query parameters. */
    probe(vendorId: string, query: SimulationProbeQuery, connection: string): SimulationProbe {
        return this.probes.probe(vendorId, query, connection)
    }

    /** Why the app may not take webhooks at this address, or null; nothing is sent or changed. */
    async refusal(url: string): SimulationRefusal {
        const allowed = await this.address.check(url)
        return allowed.ok ? null : allowed.sentence
    }

    /** Sets the address, empty for none, and values with it; answers why it was refused, or null. Waiting retries are dropped. */
    async point(vendorId: string, target: SimulationAppSettings, connection: string): SimulationRefusal {
        const { webhookUrl: url, values } = target
        const refusal = url === "" ? null : await this.refusal(url)
        if (refusal !== null) return refusal
        const record = this.store.vendor(vendorId, connection)
        record.settings = { webhookUrl: url, values: { ...record.settings.values, ...values } }
        this.dropRetries(vendorId, connection)
        return null
    }

    /** Gives up every retry that waits. */
    dropRetries(vendorId: string, connection: string): void {
        this.sender.dropRetries(vendorId, connection)
    }

    /** Writes the line of a call the app made inside its answer to a webhook. */
    recordCall(vendorId: string, { target, requestBody, response }: SimulationCallLine, connection: string): void {
        this.log.add({
            vendor: vendorId,
            shop: shopOfConnection(connection),
            kind: "api",
            method: "POST",
            target,
            status: response.status,
            durationMs: 0,
            mode: this.store.vendor(vendorId, connection).mode.mode,
            requestHeaders: {},
            requestBody,
            responseHeaders: {},
            responseBody: response.json === undefined ? (response.body ?? "") : JSON.stringify(response.json),
            signedText: null,
            deliveryId: null,
            failure: null,
            ...(response.note === undefined ? {} : { note: response.note }),
        })
    }
}
