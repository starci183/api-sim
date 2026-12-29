import type {
    SimulationContext,
    SimulationDeliveryId,
    SimulationVendor,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"
import type { AgodaConversation, AgodaMessage, AgodaState } from "./agoda.contracts"
import { uuidOf } from "./agoda-answer.policy"

const SECOND_MS = 1000
/** The retries of a booking hint: three, fifteen seconds apart; the message push publishes none, so it takes the same. */
const RETRY_SECONDS = [15, 15, 15]
const TIMEOUT_MS = 5000

/** The event types of Agoda. */
export const AGODA_EVENT = {
    token: "oauth.token",
    message: "MESSAGING_API_NEW_MESSAGE",
    hint: "booking.hint",
} as const

/** A push as the engine queues it. */
type AgodaEvent = Parameters<SimulationContext<AgodaState>["emit"]>[0]

/** The form of a token call, with the push that waits for the token. */
interface TokenCall {
    readonly form: string
    readonly push: AgodaEvent
}

const isTokenCall = (payload: unknown): payload is TokenCall =>
    isRecord(payload) && typeof payload.form === "string" && isRecord(payload.push)

const bytesOf = (payload: unknown): string => {
    if (isTokenCall(payload)) return payload.form
    return typeof payload === "string" ? payload : JSON.stringify(payload)
}

/** The `access_token` of an answer of the app's token endpoint, or null. */
export const accessTokenOf = (body: string): string | null => {
    if (!body.startsWith("{")) return null
    try {
        const value: unknown = JSON.parse(body)
        return isRecord(value) && typeof value.access_token === "string" ? value.access_token : null
    } catch (error) {
        if (error instanceof SyntaxError) return null
        throw error
    }
}

/** How Agoda sends its pushes: no signature; an answer with `<errors>` in it is a failure as any status beyond 2xx is. */
export const AGODA_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(bytesOf(payload)),
    sign: () => ({ headers: {}, signedText: null }),
    judge: ({ status, body }) => {
        const accepted = status >= 200 && status < 300
        if (accepted && !body.includes("<errors")) return { ok: true }
        return { ok: false, failure: accepted ? "body" : "status", retry: true }
    },
}

/** Sends the push that waited, once the app's token endpoint has given a token. */
export const agodaWebhookTried: NonNullable<SimulationVendor<AgodaState>["webhookTried"]> = (
    { event, verdict, receipt },
    context,
) => {
    if (!verdict.ok || !isTokenCall(event.payload)) return
    const token = accessTokenOf(receipt?.body ?? "")
    if (token !== null) context.emit({ ...event.payload.push, headers: { authorization: `Bearer ${token}` } })
}

const messagePayload = (
    context: SimulationContext<AgodaState>,
    conversation: AgodaConversation,
    message: AgodaMessage,
): Record<string, unknown> => ({
    metadata: {
        uuid: uuidOf(context.randomHex(32)),
        type: AGODA_EVENT.message,
        payload_version: "1.0",
    },
    payload: {
        message_id: message.id,
        message_type: message.type,
        timestamp: message.at,
        content: message.content,
        attributes: {},
        attachment_ids: message.attachmentIds,
        sender: { participant_type: message.sender },
        conversation: {
            property_id: context.settings.values.propertyId,
            conversation_id: conversation.id,
            conversation_reference: conversation.bookingId,
            conversation_type: "reservation",
        },
    },
})

/**
 * Pushes a message of the guest or of Agoda. With a token endpoint set, the token call goes first and the push follows its
 * answer; the id is that of the first of the two, or null when no address is set.
 */
export const pushMessage = (
    context: SimulationContext<AgodaState>,
    conversation: AgodaConversation,
    message: AgodaMessage,
): SimulationDeliveryId => {
    if (!context.settings.webhookUrl) return null
    const push = { type: AGODA_EVENT.message, payload: messagePayload(context, conversation, message) }
    const { hookTokenUrl = "", hookClientId = "", hookClientSecret = "" } = context.settings.values
    if (!hookTokenUrl) return context.emit(push)
    const form = new URLSearchParams({
        grant_type: "client_credentials",
        client_id: hookClientId,
        client_secret: hookClientSecret,
    })
    return context.emit({
        type: AGODA_EVENT.token,
        payload: { form: form.toString(), push },
        url: hookTokenUrl,
        headers: { "content-type": "application/x-www-form-urlencoded" },
    })
}
