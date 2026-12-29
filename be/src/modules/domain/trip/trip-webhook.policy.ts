import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { tripAuthorization } from "./trip-auth.policy"

const SECOND_MS = 1000
const RETRY_SECONDS = [60, 300, 900]
const TIMEOUT_MS = 10_000

/**
 * How the app can tell that a call is from Trip.com. No signature is documented: what is sent is chosen in the setup, the
 * headers of the partner API with the app's own credentials, HTTP Basic with them, or nothing.
 */
const sign = ({ settings }: SimulationSignInput): SimulationSignature => {
    const { partnerCode = "", callbackAuth = "", appUsername = "", appPassword = "" } = settings.values
    const headers: Record<string, string> = {}
    if (callbackAuth === "code") {
        headers.code = partnerCode
        headers.authorization = tripAuthorization(appUsername, appPassword)
    }
    const pair = `${appUsername}:${appPassword}`
    if (callbackAuth === "basic") headers.authorization = `Basic ${Buffer.from(pair).toString("base64")}`
    return { headers, signedText: null }
}

const statusOf = (body: string): string => {
    try {
        const value: unknown = JSON.parse(body)
        return isRecord(value) && typeof value.status === "string" ? value.status : ""
    } catch (error) {
        return error instanceof SyntaxError ? "" : "unreadable"
    }
}

/**
 * The retry waits and the timeout are not documented. An answer with HTTP 200 and a `status`, `Failed` included, is an
 * answer and ends the delivery; anything else is sent again.
 */
export const TRIP_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(payload)),
    sign,
    judge: ({ status, body }) => {
        if (status !== 200) return { ok: false, failure: "status", retry: true }
        return statusOf(body) === "" ? { ok: false, failure: "body", retry: true } : { ok: true }
    },
}
