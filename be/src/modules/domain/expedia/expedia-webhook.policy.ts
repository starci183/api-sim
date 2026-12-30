import { createHmac } from "node:crypto"
import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationDeliveryId,
    SimulationVendor,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import type { ExpediaCallback, ExpediaNotice, ExpediaState } from "./expedia.contracts"

const SECOND_MS = 1000
const TIMEOUT_SECONDS = 10
/** An exponential schedule that ends near the 2.5 hours published for reservation notifications. */
const RETRY_SECONDS = [60, 120, 240, 480, 960, 1920, 3840]
const KEPT = 100

/** The event names of the notification service that the simulator sends or lets an app subscribe to. */
export const EXPEDIA_EVENTS = {
    reservation: "ReservationNotificationEvent",
    waiverRequested: "ReservationCancelWaiverRequested",
    waiverResolved: "ReservationCancelWaiverResolved",
    threadCreated: "MessageThreadCreated",
    message: "MessageReceived",
    messageAttributes: "MessageAttributesUpdated",
    reviewSubmitted: "GuestReviewSubmitted",
    reviewApproved: "ReviewsApproved",
    responseApproved: "ReviewsManagementResponseApproved",
    responseRejected: "ReviewsManagementResponseRejected",
} as const

/** What a queued notification carries: the body, the keys that sign it, how long to wait, and whether it is a test. */
interface Envelope {
    readonly body: Readonly<Record<string, unknown>>
    readonly apiKey: string
    readonly secrets: ReadonlyArray<string>
    readonly isTest: boolean
    /** Absent in a notification queued before it was kept. */
    readonly timeoutMs?: number
}

const isEnvelope = (payload: unknown): payload is Envelope =>
    isRecord(payload) && isRecord(payload.body) && Array.isArray(payload.secrets)

/** The `x-eg-notification-signature-v2` value: one Base64 HMAC-SHA256 of `timestamp.body` for each living secret. */
export const expediaSignature = (timestamp: string, body: string, secrets: ReadonlyArray<string>): string => {
    const signed = `${timestamp}.${body}`
    const digests = secrets.map((secret) => createHmac("sha256", secret).update(signed).digest("base64"))
    return `sha256=${digests.join(",")}`
}

/** How the notification service sends: the signature over the time and the body, and 200 as the only receipt. */
export const EXPEDIA_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_SECONDS * SECOND_MS,
    timeoutOf: (event) =>
        (isEnvelope(event.payload) ? event.payload.timeoutMs : undefined) ?? TIMEOUT_SECONDS * SECOND_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(isEnvelope(payload) ? payload.body : payload)),
    sign: ({ body, timestampMs, event }) => {
        if (!isEnvelope(event.payload)) return { headers: {}, signedText: null }
        const timestamp = String(timestampMs)
        const text = body.toString("utf8")
        return {
            headers: {
                "content-type": "application/json",
                "api-key": event.payload.apiKey,
                "x-eg-notification-timestamp": timestamp,
                "x-eg-notification-signature-v2": expediaSignature(timestamp, text, event.payload.secrets),
            },
            signedText: `${timestamp}.${text}`,
        }
    },
    judge: ({ status }) => (status === 200 ? { ok: true } : { ok: false, failure: "status", retry: true }),
}

/** Where one event goes and which keys sign it. */
interface Target {
    readonly url?: string
    readonly apiKey: string
    readonly secrets: ReadonlyArray<string>
    /** The `requestTimeoutSeconds` of the callback; none for the address of the settings. */
    readonly timeoutSeconds?: number
}

const livingSecrets = (callback: ExpediaCallback, now: Date): ReadonlyArray<string> => {
    const until = callback.previousSecretExpirationDateTime
    const previous = callback.previousSecret
    return previous !== null && until !== null && Date.parse(`${until}Z`) > now.getTime()
        ? [callback.secret, previous]
        : [callback.secret]
}

/**
 * An app that registered callback configurations hears only what it subscribed to; one that registered none takes every
 * event at the address of the simulator's settings.
 */
const targetOf = (context: SimulationContext<ExpediaState>, eventType: string): Target | null => {
    const { callbacks, subscriptions } = context.state
    if (callbacks.length === 0) {
        const { apiKey = "", signingSecret = "" } = context.settings.values
        return context.settings.webhookUrl ? { apiKey, secrets: [signingSecret] } : null
    }
    const subscribed = subscriptions.find((candidate) => candidate.eventType === eventType)
    const callback = callbacks.find((candidate) => candidate.id === subscribed?.callbackConfigId)
    if (!callback) return null
    return {
        url: callback.callbackUrl,
        apiKey: callback.apiKey,
        secrets: livingSecrets(callback, context.now()),
        timeoutSeconds: callback.requestTimeoutSeconds,
    }
}

/** Queues a notice under the keys of whoever takes its event; null when nobody does. */
export const sendNotice = (
    context: SimulationContext<ExpediaState>,
    notice: ExpediaNotice,
    isTest = false,
): SimulationDeliveryId => {
    const target = targetOf(context, notice.eventType)
    if (target === null) return null
    const envelope: Envelope = {
        body: {
            event_name: notice.eventType,
            creation_time: notice.createdAt,
            notification_id: notice.notificationId,
            payload: notice.payload,
        },
        apiKey: target.apiKey,
        secrets: target.secrets,
        isTest,
        ...(target.timeoutSeconds === undefined ? {} : { timeoutMs: target.timeoutSeconds * SECOND_MS }),
    }
    return context.emit({
        type: notice.eventType,
        payload: envelope,
        ...(target.url === undefined ? {} : { url: target.url }),
    })
}

/** A new notice of an event that just happened. */
export const noticeOf = (
    context: SimulationContext<ExpediaState>,
    eventType: string,
    payload: Readonly<Record<string, unknown>>,
): ExpediaNotice => {
    const hex = context.randomHex(32)
    return {
        notificationId: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`,
        eventType,
        createdAt: context.now().toISOString(),
        payload,
    }
}

/** Tells the app of an event. */
export const notify = (
    context: SimulationContext<ExpediaState>,
    eventType: string,
    payload: Readonly<Record<string, unknown>>,
): SimulationDeliveryId => sendNotice(context, noticeOf(context, eventType, payload))

/** Keeps what the app did not take for the replay, and lets a waiting test notification go on. */
export const expediaWebhookTried: NonNullable<SimulationVendor<ExpediaState>["webhookTried"]> = (
    { event, verdict, receipt, isLast },
    context,
) => {
    if (!isEnvelope(event.payload)) return
    const { body, isTest } = event.payload
    const notificationId = String(body.notification_id)
    if (isTest) {
        const outcome = { notificationId, status: receipt?.status ?? null, isDelivered: verdict.ok }
        context.state.tests = [...context.state.tests, outcome].slice(-KEPT)
        context.wake()
        return
    }
    const rest = context.state.undelivered.filter((held) => held.notificationId !== notificationId)
    if (verdict.ok || !isLast) {
        context.state.undelivered = rest
        return
    }
    const failed = {
        notificationId,
        eventType: event.type,
        createdAt: String(body.creation_time),
        payload: isRecord(body.payload) ? body.payload : {},
        errorCode: receipt === null ? "UNREACHABLE" : `HTTP_${receipt.status}`,
        errorMessage: receipt === null ? "No answer came." : `The callback answered ${receipt.status}.`,
    }
    context.state.undelivered = [...rest, failed].slice(-KEPT)
}
