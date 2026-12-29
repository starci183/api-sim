import { createHmac } from "node:crypto"
import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"

const TIMEOUT_MS = 5000

/**
 * Sapo documents no signature, so nothing is signed unless the setting `signWebhooks` is on; then the headers of the
 * assumption are added: `X-Sapo-Hmac-Sha256`, base64 over the raw body by the secret of the app that made the webhook,
 * and `X-Sapo-Topic`.
 */
const sign = ({ body, settings, event }: SimulationSignInput): SimulationSignature => {
    if (settings.values.signWebhooks !== "true") return { headers: {}, signedText: null }
    const isApp = isRecord(event.payload) && event.payload.owner === "app"
    const secret = (isApp ? settings.values.clientSecret : settings.values.apiSecret) ?? ""
    const digest = createHmac("sha256", secret).update(body).digest("base64")
    return {
        headers: { "x-sapo-hmac-sha256": digest, "x-sapo-topic": event.type },
        signedText: body.toString("utf8"),
    }
}

/** How the simulator sends Sapo's webhooks; retries are not documented, so none is made. */
export const SAPO_WEBHOOK: SimulationWebhookPolicy = {
    setBy: "call",
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: [],
    scheduleIsPublished: false,
    retriesUnreachable: false,
    serialize: (payload) => Buffer.from(JSON.stringify(isRecord(payload) ? payload.body : payload)),
    sign,
    judge: ({ status }) =>
        status >= 200 && status < 300 ? { ok: true } : { ok: false, failure: "status", retry: false },
}
