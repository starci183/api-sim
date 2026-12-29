import type { SimulationWebhookPolicy } from "@modules/platform/simulation-vendor"

const SECOND_MS = 1000
// guess: Google says it retries with exponential backoff and publishes no steps
const RETRY_SECONDS = [10, 60, 300, 1800, 3600]
// guess: the timeout is not published
const TIMEOUT_MS = 10_000
const ACCEPTED = new Set([102, 200, 201, 202, 204])
const RETRIED = new Set([500, 502, 503, 504])

/** How Google sends its watch notices: no body and no signature; everything is in the `X-Goog-*` headers of the event. */
export const GOOGLE_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: () => Buffer.alloc(0),
    sign: () => ({ headers: {}, signedText: null }),
    judge: ({ status }) =>
        ACCEPTED.has(status) ? { ok: true } : { ok: false, failure: "status", retry: RETRIED.has(status) },
}
