import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { HttpError, HttpErrorCode, InjectRawSender, type RawSender } from "@modules/platform/http"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { shopOfConnection } from "./connection.policy"
import type { SimulationFailure, SimulationReceipt } from "@modules/platform/simulation-vendor"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationLogEvent } from "./simulation.log-events"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"

/** What one probe came to; a null receipt carries why. */
interface Probed {
    readonly receipt: SimulationReceipt | null
    readonly failure: SimulationFailure | null
    readonly responseBody: string
}

@Injectable()
/** One GET to the app's webhook address, as a vendor checks it: the same guard, pinned address, timeout and log. */
export class WebhookProbeService {
    constructor(
        @InjectClock() private readonly clock: Clock,
        @InjectRawSender() private readonly sender: RawSender,
        @InjectLogger() private readonly logger: Logger,
        private readonly address: WebhookAddressService,
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly log: SimulationLogService,
    ) {}

    /** The app's answer, or null when no address is set, it is refused or it cannot be reached. */
    async probe(
        vendorId: string,
        query: Readonly<Record<string, string>>,
        connection: string = this.store.connection(vendorId),
    ): Promise<SimulationReceipt | null> {
        const { settings, mode } = this.store.vendor(vendorId, connection)
        const { webhookUrl } = settings
        const { webhook } = this.registry.get(vendorId)
        if (!webhookUrl || !webhook) return null
        const started = this.clock.now()
        const url = new URL(webhookUrl)
        for (const [name, value] of Object.entries(query)) url.searchParams.append(name, value)
        const target = url.toString()
        const { receipt, failure, responseBody } = await this.exchange(vendorId, target, webhook.timeoutMs)
        this.log.add({
            vendor: vendorId,
            shop: shopOfConnection(connection),
            kind: "webhook",
            method: "GET",
            target,
            status: receipt?.status ?? null,
            durationMs: this.clock.now().getTime() - started.getTime(),
            mode: mode.mode,
            requestHeaders: {},
            requestBody: "",
            responseHeaders: {},
            responseBody,
            signedText: null,
            deliveryId: null,
            failure,
        })
        this.store.touch()
        return receipt
    }

    private async exchange(vendorId: string, url: string, timeoutMs: number): Promise<Probed> {
        const allowed = await this.address.check(url)
        if (!allowed.ok) {
            const failure = allowed.unresolvable ? "connection" : "refused"
            return { receipt: null, failure, responseBody: allowed.sentence }
        }
        try {
            const { status, body } = await this.sender.send({
                url,
                method: "GET",
                headers: {},
                timeoutMs,
                address: allowed.address,
            })
            return { receipt: { status, body }, failure: null, responseBody: body }
        } catch (error) {
            if (!(error instanceof HttpError))
                this.logger.error(SimulationLogEvent.WebhookFailed, error, { vendor: vendorId })
            const timedOut = error instanceof HttpError && error.code === HttpErrorCode.Timeout
            return { receipt: null, failure: timedOut ? "timeout" : "connection", responseBody: "" }
        }
    }
}
