import { createHmac } from "node:crypto"
import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"

const SECOND_MS = 1000
const TIMEOUT_MS = 5000

// The vendor tells 19 retries over 48 hours and not their spacing: the simulator's own, growing to a little over three hours.
const RETRY_SECONDS = [60, 300, 900, 1800, 3600, 7200, ...Array.from({ length: 13 }, () => 12_000)]

/** `X-Haravan-Hmacsha256`: base64 of the HMAC-SHA256 of the raw body, by the app secret or the shop's webhook secret. */
const sign = ({ body, settings, event }: SimulationSignInput): SimulationSignature => {
    const isApp = isRecord(event.payload) && event.payload.signer === "app"
    const secret = (isApp ? settings.values.appSecret : settings.values.webhookSecret) ?? ""
    const digest = createHmac("sha256", secret).update(body).digest("base64")
    return { headers: { "x-haravan-hmacsha256": digest }, signedText: body.toString("utf8") }
}

/** How Haravan sends, signs and judges its webhooks: only 200 within five seconds counts, everything else is sent again. */
export const HARAVAN_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(isRecord(payload) ? payload.body : payload)),
    sign,
    judge: ({ status }) => (status === 200 ? { ok: true } : { ok: false, failure: "status", retry: true }),
}
