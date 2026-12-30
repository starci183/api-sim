import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationSignInput,
    SimulationSignature,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"

const SECOND_MS = 1000
const TIMEOUT_MS = 10_000
// guess: the retries and the timeout of the Notification Service are not documented
const RETRY_SECONDS = [60, 300, 1800]

/** The call to the app's token URL, which stands before an `oauth` notification. */
export interface BookingTokenCall {
    /** The form the token URL takes. */
    readonly form: string
    /** The notification that follows once the app gave a token. */
    readonly notification: object
    /** The name of that notification in the log. */
    readonly type: string
}

/** Whether an event payload is the token call, not a notification. */
export const isBookingTokenCall = (payload: unknown): payload is BookingTokenCall =>
    isRecord(payload) && typeof payload.form === "string" && isRecord(payload.notification)

/** `basic` sends the login the app gave Booking.com; an `oauth` notification carries its bearer already. */
const sign = ({ settings, event }: SimulationSignInput): SimulationSignature => {
    const { notificationAuth, notificationClientId = "", notificationClientSecret = "" } = settings.values
    if (notificationAuth !== "basic" || isBookingTokenCall(event.payload)) return { headers: {}, signedText: null }
    const login = Buffer.from(`${notificationClientId}:${notificationClientSecret}`).toString("base64")
    return { headers: { authorization: `Basic ${login}` }, signedText: null }
}

/** How the Connectivity Notification Service sends and judges: `200` says it arrived. */
export const BOOKING_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(isBookingTokenCall(payload) ? payload.form : JSON.stringify(payload)),
    sign,
    judge: ({ status }) => (status === 200 ? { ok: true } : { ok: false, failure: "status", retry: true }),
}
