import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { childOf, readXml } from "@modules/platform/xml"
import { basicHeader } from "./traveloka-auth.policy"

const SECOND_MS = 1000
const RETRY_SECONDS = [60, 300]
const TIMEOUT_MS = 10_000

/** No signature is documented; HTTP Basic goes when the setup holds a user name for the app, else nothing. */
const sign = ({ settings }: SimulationSignInput): SimulationSignature => {
    const { appUsername = "", appPassword = "" } = settings.values
    const headers: Record<string, string> =
        appUsername === "" ? {} : { authorization: basicHeader(appUsername, appPassword) }
    return { headers, signedText: null }
}

/** True for an OpenTravel answer: it says `Success` or `Errors`. */
const isAnswer = (body: string): boolean => {
    const read = readXml(Buffer.from(body))
    return read.ok && Boolean(childOf(read.root, "Success") ?? childOf(read.root, "Errors"))
}

/**
 * Retries and timeout are not documented. An XML answer with `Success` or `Errors` ends the delivery; anything else is sent
 * again.
 */
export const TRAVELOKA_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(String(payload)),
    sign,
    judge: ({ status, body }) => {
        if (status !== 200) return { ok: false, failure: "status", retry: true }
        return isAnswer(body) ? { ok: true } : { ok: false, failure: "body", retry: true }
    },
}
