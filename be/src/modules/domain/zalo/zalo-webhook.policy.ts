import { createHash } from "node:crypto"
import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"

const SECOND_MS = 1000
const RETRY_SECONDS = [30, 300, 900, 1800, 3600]
const TIMEOUT_MS = 2000

/** `X-ZEvent-Signature`: a plain SHA-256 of app id, body, the body's `timestamp` and the OA secret; no HMAC. */
const sign = ({ body, settings, event, attempt }: SimulationSignInput): SimulationSignature => {
    const { appId = "", oaSecretKey = "", signaturePrefix } = settings.values
    const timestamp = isRecord(event.payload) ? String(event.payload.timestamp) : ""
    const signed = `${appId}${body.toString("utf8")}${timestamp}`
    const digest = createHash("sha256").update(`${signed}${oaSecretKey}`).digest("hex")
    return {
        headers: {
            "x-zevent-signature": signaturePrefix === "true" ? `mac=${digest}` : digest,
            ...(attempt > 1 ? { num_retry: String(attempt - 1) } : {}),
        },
        signedText: signed,
    }
}

/** How Zalo sends, signs and judges its webhooks: it retries only when no connection could be made. */
export const ZALO_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: true,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(payload)),
    sign,
    judge: ({ status }) => (status === 200 ? { ok: true } : { ok: false, failure: "status", retry: false }),
}
