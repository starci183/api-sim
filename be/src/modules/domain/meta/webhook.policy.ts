import { createHmac } from "node:crypto"
import type {
    SimulationContext,
    SimulationDeliveryId,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import type { MetaPage, MetaState } from "./meta.contracts"

const NON_ASCII = /[\u0080-\uffff]/g

/** JSON with every non-ASCII code unit as `\uXXXX`, so a hash of the text and of its escaped form agree. */
export const escapedJson = (payload: unknown): Buffer =>
    Buffer.from(
        JSON.stringify(payload).replaceAll(
            NON_ASCII,
            (char) => `\\u${(char.codePointAt(0) ?? 0).toString(16).padStart(4, "0")}`,
        ),
    )

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** Invented: Meta says "at once, then less often for 36 hours" and publishes no times. */
export const RETRY_DELAYS_MS: ReadonlyArray<number> = [
    1000,
    MINUTE,
    5 * MINUTE,
    15 * MINUTE,
    HOUR,
    4 * HOUR,
    10 * HOUR,
    20 * HOUR,
]

/** How Meta sends, signs and judges a webhook. */
export const META_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: 5000,
    retryDelaysMs: RETRY_DELAYS_MS,
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: escapedJson,
    sign: ({ body, settings }) => ({
        headers: {
            "x-hub-signature-256": `sha256=${createHmac("sha256", settings.values.appSecret ?? "")
                .update(body)
                .digest("hex")}`,
        },
        signedText: body.toString("utf8"),
    }),
    judge: (receipt) => (receipt.status === 200 ? { ok: true } : { ok: false, failure: "status", retry: true }),
}

/** One event of a Page or of its Instagram account. */
export interface PageEvent {
    /** The webhook field the Page must be subscribed to; several mean any of them. */
    readonly fields: ReadonlyArray<string>
    /** Top-level `object` of the webhook body. */
    readonly object: "page" | "instagram"
    /** `messaging` for conversations, `changes` for feed, comments and leads. */
    readonly kind: "messaging" | "changes"
    /** The `messaging` item or `changes` value put in the entry. */
    readonly item: object
    /** Event name shown in the delivery log. */
    readonly type: string
}

/** Queues the event when the Page is subscribed; the ids of what was queued. */
export const send = (context: SimulationContext<MetaState>, page: MetaPage, event: PageEvent): Array<string> => {
    if (!event.fields.some((field) => page.subscribedFields.includes(field))) return []
    const id = event.object === "page" ? page.id : page.instagramId
    // `entry.time` is in milliseconds for messaging and in seconds for changes.
    const time = event.kind === "messaging" ? context.now().getTime() : Math.floor(context.now().getTime() / 1000)
    const delivery: SimulationDeliveryId = context.emit({
        type: event.type,
        payload: { object: event.object, entry: [{ id, time, [event.kind]: [event.item] }] },
    })
    return delivery === null ? [] : [delivery]
}

/** Asks the app to echo a challenge, as Meta does before it sends webhooks; notes and answers whether it did. */
export const verifyWebhook = async (context: SimulationContext<MetaState>): Promise<boolean> => {
    const challenge = String(context.nextNumber("challenge", 1_158_201_443))
    const receipt = await context.probe({
        "hub.mode": "subscribe",
        "hub.verify_token": context.settings.values.verifyToken ?? "",
        "hub.challenge": challenge,
    })
    context.state.webhookVerified = receipt?.status === 200 && receipt.body === challenge
    return context.state.webhookVerified
}
