import { Injectable } from "@nestjs/common"
import type {
    SimulationAppSettings,
    SimulationCallLine,
    SimulationDeliveryId,
    SimulationEvent,
    SimulationProbe,
    SimulationProbeQuery,
    SimulationRefusal,
} from "./simulation.contracts"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { WebhookAddressService } from "./webhook-address.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService, type ContextOf } from "./webhook-sender.service"

@Injectable()
/** What a vendor does with the webhooks of its app: send one, check the address, and point them elsewhere when its API can. */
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
    emit(vendorId: string, event: SimulationEvent): SimulationDeliveryId {
        return this.sender.emit(vendorId, event)
    }

    /** Calls the app's address once with these query parameters. */
    probe(vendorId: string, query: SimulationProbeQuery): SimulationProbe {
        return this.probes.probe(vendorId, query)
    }

    /** Sets the address, empty for none, and values with it; answers why it was refused, or null. Waiting retries are dropped. */
    async point(vendorId: string, target: SimulationAppSettings): SimulationRefusal {
        const { webhookUrl: url, values } = target
        const allowed = url === "" ? null : await this.address.check(url)
        if (allowed?.ok === false) return allowed.sentence
        const record = this.store.vendor(vendorId)
        record.settings = { webhookUrl: url, values: { ...record.settings.values, ...values } }
        this.dropRetries(vendorId)
        return null
    }

    /** Gives up every retry that waits. */
    dropRetries(vendorId: string): void {
        this.sender.dropRetries(vendorId)
    }

    /** Writes the line of a call the app made inside its answer to a webhook. */
    recordCall(vendorId: string, { target, requestBody, response }: SimulationCallLine): void {
        this.log.add({
            vendor: vendorId,
            kind: "api",
            method: "POST",
            target,
            status: response.status,
            durationMs: 0,
            mode: this.store.vendor(vendorId).mode.mode,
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
