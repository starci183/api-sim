import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { HttpError, HttpErrorCode, InjectRawSender, type RawSender } from "@modules/platform/http"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { shopOfConnection } from "./connection.policy"
import type {
    SimulationFailure,
    SimulationHeaders,
    SimulationReceipt,
    SimulationVerdict,
} from "@modules/platform/simulation-vendor"
import type { SimulationAttempt } from "./simulation-view.contracts"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationLogEvent } from "./simulation.log-events"
import { SimulationStoreService } from "./simulation-store.service"
import type { StoredDelivery } from "./simulation-runtime.contracts"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"

/** One try and what the engine does about it. */
export interface Tried {
    /** The record of the try, to add to the delivery. */
    readonly attempt: SimulationAttempt
    /** Whether it arrived and, if not, whether to try again. */
    readonly verdict: SimulationVerdict
    /** What the app answered, unmasked, for the vendor alone; null when no answer came. */
    readonly receipt: SimulationReceipt | null
}

interface Exchange {
    readonly headers: SimulationHeaders
    readonly signedText: string | null
    status: number | null
    responseHeaders: SimulationHeaders
    responseBody: string
}

const failed = (failure: SimulationFailure, retry: boolean): SimulationVerdict => ({ ok: false, failure, retry })

/** What one exchange came to. */
interface Judged {
    readonly verdict: SimulationVerdict
    readonly sent: Exchange
}

@Injectable()
/** One try of one delivery: the address guard, a fresh signature, the call, the vendor's judgement and the log line. */
export class WebhookAttemptService {
    constructor(
        @InjectClock() private readonly clock: Clock,
        @InjectRawSender() private readonly sender: RawSender,
        @InjectLogger() private readonly logger: Logger,
        private readonly address: WebhookAddressService,
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly log: SimulationLogService,
    ) {}

    /** Sends the delivery once; the signature carries the real time. */
    async send(delivery: StoredDelivery): Promise<Tried> {
        const started = this.clock.now()
        const exchange: Exchange = {
            headers: {},
            signedText: null,
            status: null,
            responseHeaders: {},
            responseBody: "",
        }
        const { mode } = this.store.vendor(delivery.vendor, delivery.connection).mode
        const { verdict, sent } = await this.exchange(delivery, started, exchange)
        const failure = verdict.ok ? null : verdict.failure
        const durationMs = this.clock.now().getTime() - started.getTime()
        this.log.add({
            vendor: delivery.vendor,
            shop: shopOfConnection(delivery.connection),
            kind: "webhook",
            method: "POST",
            target: delivery.url,
            status: sent.status,
            durationMs,
            mode,
            requestHeaders: sent.headers,
            requestBody: Buffer.from(delivery.body, "base64"),
            responseHeaders: sent.responseHeaders,
            responseBody: sent.responseBody,
            signedText: sent.signedText,
            deliveryId: delivery.id,
            failure,
        })
        const attempt: SimulationAttempt = {
            number: delivery.attempts.length + 1,
            at: started.toISOString(),
            status: sent.status,
            durationMs,
            failure,
            responseBody: this.log.mask(sent.responseBody, shopOfConnection(delivery.connection)),
        }
        const receipt = sent.status === null ? null : { status: sent.status, body: sent.responseBody }
        return { attempt, verdict, receipt }
    }

    private async exchange(delivery: StoredDelivery, started: Date, empty: Exchange): Promise<Judged> {
        const { webhook } = this.registry.get(delivery.vendor)
        if (!webhook)
            return {
                verdict: failed("refused", false),
                sent: { ...empty, responseBody: "This vendor sends no webhooks." },
            }
        const allowed = await this.address.check(delivery.url)
        if (!allowed.ok) {
            const verdict = allowed.unresolvable
                ? failed("connection", webhook.retriesUnreachable)
                : failed("refused", false)
            return { verdict, sent: { ...empty, responseBody: allowed.sentence } }
        }
        let sent = empty
        try {
            const body = Buffer.from(delivery.body, "base64")
            const { settings } = this.store.vendor(delivery.vendor, delivery.connection)
            const signature = webhook.sign({
                body,
                settings,
                timestampSeconds: Math.floor(started.getTime() / 1000),
                timestampMs: started.getTime(),
                event: delivery.event,
                attempt: delivery.retries + 1,
            })
            const headers = {
                ...(body.length > 0 ? { "content-type": "application/json" } : {}),
                ...delivery.event.headers,
                ...signature.headers,
            }
            sent = { ...empty, headers, signedText: signature.signedText }
            const answer = await this.sender.send({
                url: delivery.url,
                method: "POST",
                headers,
                body,
                timeoutMs: webhook.timeoutOf?.(delivery.event) ?? webhook.timeoutMs,
                address: allowed.address,
            })
            sent = { ...sent, status: answer.status, responseHeaders: answer.headers, responseBody: answer.body }
            return { verdict: webhook.judge({ status: answer.status, body: answer.body }, settings), sent }
        } catch (error) {
            if (error instanceof HttpError) {
                const failure = error.code === HttpErrorCode.Timeout ? "timeout" : "connection"
                return { verdict: failed(failure, webhook.retriesUnreachable), sent }
            }
            this.logger.error(SimulationLogEvent.WebhookFailed, error, { vendor: delivery.vendor, type: delivery.type })
            return { verdict: failed("connection", false), sent }
        }
    }
}
