/** How KiotViet signs, sends and judges its webhooks. */
import { createHmac } from "node:crypto"
import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"

const TIMEOUT_MS = 5000
// assumed: the number of retries and their spacing are not documented
const RETRY_DELAYS_MS = [60_000, 600_000]

/** The answers after which KiotViet stops sending to an endpoint, as documented. */
export const STOPPING_STATUSES: ReadonlySet<number> = new Set([400, 401, 403, 404, 405])

/**
 * `X-Hub-Signature`: HMAC-SHA256 of the body with the subscriber's secret. KiotViet does not say whether the key is the
 * Base64 text or its bytes, how the digest is written or whether it has a prefix, so all three are settings. A
 * subscriber that gave no secret gets no header.
 */
const sign = ({ body, settings, event }: SimulationSignInput): SimulationSignature => {
    const secret = isRecord(event.payload) && typeof event.payload.secret === "string" ? event.payload.secret : ""
    if (secret === "") return { headers: {}, signedText: null }
    const { signatureKey, signatureEncoding, signaturePrefix } = settings.values
    const key = signatureKey === "text" ? Buffer.from(secret, "utf8") : Buffer.from(secret, "base64")
    const digest = createHmac("sha256", key)
        .update(body)
        .digest(signatureEncoding === "base64" ? "base64" : "hex")
    return {
        headers: { "x-hub-signature": signaturePrefix === "true" ? `sha256=${digest}` : digest },
        signedText: body.toString("utf8"),
    }
}

/** KiotViet's webhook rules. */
export const KIOTVIET_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_DELAYS_MS,
    scheduleIsPublished: false,
    retriesUnreachable: true,
    setBy: "call",
    // each planned retry is a new attempt, and the body says which
    serialize: (payload, attempt) => {
        const body = isRecord(payload) ? payload.body : payload
        const numbered = isRecord(body) && "Attempt" in body ? { ...body, Attempt: attempt } : body
        return Buffer.from(JSON.stringify(numbered))
    },
    sign,
    judge: ({ status }) =>
        status === 200 ? { ok: true } : { ok: false, failure: "status", retry: !STOPPING_STATUSES.has(status) },
}
