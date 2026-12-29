import { Injectable } from "@nestjs/common"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { eachInOrder } from "@modules/platform/primitives"
import { InjectTimer, type Timer } from "@modules/platform/retry"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { spendMode, webhookEffect } from "./mode.policy"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import type { SimulationContext, SimulationDeliveryId, SimulationEvent } from "./simulation.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogEvent } from "./simulation.log-events"
import { SimulationStoreService } from "./simulation-store.service"
import type { StoredDelivery } from "./simulation-runtime.contracts"
import type { SimulationOptions } from "./simulation.options"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAttemptService, type Tried } from "./webhook-attempt.service"

const KEPT_DELIVERIES = 200
const FAST = 60

/** Makes the context a vendor hears of a try with. */
export type ContextOf = (vendorId: string) => SimulationContext<unknown>

@Injectable()
/** Queues webhooks, sends them, retries on the simulated clock and sends one again when asked. */
export class WebhookSenderService {
    /** Delivery id to the id of its waiting retry on the simulated clock. */
    private readonly retries = new Map<string, number>()
    private readonly inFlight = new Set<Promise<void>>()
    private contextOf: ContextOf | null = null

    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        @InjectTimer() private readonly timer: Timer,
        @InjectLogger() private readonly logger: Logger,
        private readonly store: SimulationStoreService,
        private readonly registry: VendorRegistryService,
        private readonly clock: SimulatedClockService,
        private readonly hex: RandomHexService,
        private readonly attempt: WebhookAttemptService,
    ) {}

    /** Serialises the event once and sends it on its way; null when there is no address. */
    emit(vendorId: string, event: SimulationEvent): SimulationDeliveryId {
        const { webhook } = this.registry.get(vendorId)
        const record = this.store.vendor(vendorId)
        const url = event.url ?? record.settings.webhookUrl
        if (!url) return null
        const delivery: StoredDelivery = {
            id: `dlv_${this.hex.of(16)}`,
            vendor: vendorId,
            type: event.type,
            url,
            state: "sending",
            attempts: [],
            nextAttemptAt: null,
            scheduleIsPublished: webhook.scheduleIsPublished,
            body: webhook.serialize(event.payload).toString("base64"),
            event,
            retries: 0,
        }
        record.deliveries = [...record.deliveries, delivery].slice(-KEPT_DELIVERIES)
        const effect = webhookEffect(record.mode)
        if (effect.used) record.mode = spendMode(record.mode)
        this.store.touch()
        this.track(delivery, async () => {
            if (effect.delayed) await this.pause(this.options.slowDelayMs)
            await this.dispatch(delivery, effect.copies)
        })
        return delivery.id
    }

    /** Sends a delivery once more now, with the same bytes. A retry that was waiting stays unless this try succeeds. */
    async replay(id: string): Promise<StoredDelivery> {
        const delivery = this.registry
            .all()
            .flatMap((vendor) => this.store.vendor(vendor.id).deliveries)
            .find((candidate) => candidate.id === id)
        if (!delivery)
            throw new SimulationError({
                code: SimulationErrorCode.NotFound,
                params: { message: `No delivery "${id}".` },
            })
        const tried = await this.once(delivery)
        if (tried.verdict.ok) this.finish(delivery, "delivered")
        else if (!this.retries.has(id)) this.finish(delivery, "failed")
        await this.tell(delivery, [tried])
        this.store.touch()
        return delivery
    }

    /** Takes the maker of contexts, which itself needs this sender and so cannot be injected here. */
    useContexts(contextOf: ContextOf): void {
        this.contextOf = contextOf
    }

    /** Gives up every retry of one vendor that waits; a try that is on its way ends as it does. */
    dropRetries(vendorId: string): void {
        for (const delivery of this.store.vendor(vendorId).deliveries)
            if (delivery.state === "waiting") this.finish(delivery, "failed")
        this.store.touch()
    }

    /** Answers once no webhook is being sent. */
    async settled(): Promise<void> {
        if (this.inFlight.size === 0) return
        await Promise.all(this.inFlight)
        await this.settled()
    }

    private track(delivery: StoredDelivery, work: () => Promise<void>): void {
        const running = work()
            .catch((error: unknown) => {
                this.logger.error(SimulationLogEvent.WebhookFailed, error, { vendor: delivery.vendor })
            })
            .finally(() => {
                this.inFlight.delete(running)
            })
        this.inFlight.add(running)
    }

    private pause(delayMs: number): Promise<void> {
        return new Promise((resolve) => {
            this.timer.schedule(resolve, delayMs)
        })
    }

    private async once(delivery: StoredDelivery): Promise<Tried> {
        const tried = await this.attempt.send(delivery)
        delivery.attempts = [...delivery.attempts, tried.attempt]
        return tried
    }

    /** Sends the copies of one try and decides what comes next; one accepted copy is enough. */
    private async dispatch(delivery: StoredDelivery, copies: number): Promise<void> {
        delivery.state = "sending"
        delivery.nextAttemptAt = null
        const tries: Array<Tried> = []
        await eachInOrder(Array.from({ length: copies }), async () => {
            tries.push(await this.once(delivery))
        })
        const last = tries.at(-1)?.verdict
        if (tries.some(({ verdict }) => verdict.ok)) this.finish(delivery, "delivered")
        else if (last?.ok === false && last.retry) this.retryLater(delivery)
        else this.finish(delivery, "failed")
        await this.tell(delivery, tries)
        this.store.touch()
    }

    /** Tells the vendor what came of each try, when it asks to know. */
    private async tell(delivery: StoredDelivery, tries: ReadonlyArray<Tried>): Promise<void> {
        const vendor = this.registry.get(delivery.vendor)
        const { contextOf } = this
        if (!vendor.webhookTried || contextOf === null) return
        const isLast = delivery.state !== "waiting"
        await eachInOrder(tries, async ({ verdict, receipt }) => {
            await vendor.webhookTried?.({ event: delivery.event, verdict, receipt, isLast }, contextOf(delivery.vendor))
        })
    }

    private retryLater(delivery: StoredDelivery): void {
        const record = this.store.vendor(delivery.vendor)
        const delay = this.registry.get(delivery.vendor).webhook.retryDelaysMs[delivery.retries]
        if (delay === undefined || !record.deliveries.includes(delivery)) {
            this.finish(delivery, "failed")
            return
        }
        const wait = record.retrySpeed === "fast" ? Math.round(delay / FAST) : delay
        delivery.retries += 1
        delivery.state = "waiting"
        delivery.nextAttemptAt = new Date(this.clock.now().getTime() + wait).toISOString()
        const retry = this.clock.schedule(
            wait,
            async () => {
                this.retries.delete(delivery.id)
                await this.dispatch(delivery, 1)
            },
            delivery.vendor,
        )
        this.retries.set(delivery.id, retry)
    }

    private finish(delivery: StoredDelivery, state: "delivered" | "failed"): void {
        const retry = this.retries.get(delivery.id)
        if (retry !== undefined) this.clock.cancel(retry)
        this.retries.delete(delivery.id)
        delivery.state = state
        delivery.nextAttemptAt = null
    }
}
