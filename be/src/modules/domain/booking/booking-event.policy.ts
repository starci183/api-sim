import { isRecord } from "@modules/platform/primitives"
import type { SimulationContext, SimulationDeliveryId, SimulationVendor } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import { bookingJson } from "./booking-body.policy"
import type { BookingConversation, BookingMessage } from "./booking.contracts"
import { isBookingTokenCall } from "./booking-webhook.policy"

export const BOOKING_NEW_MESSAGE = "MESSAGING_API_NEW_MESSAGE"
export const BOOKING_PHISHING = "ACCSEC_PARTNER_PHISHING"
const TOKEN_TYPE = "OAUTH_TOKEN"
const ANSWER_MAX = 16_384

type Context = SimulationContext<BookingStore>

/** The body every notification shares. */
const envelope = (context: Context, type: string, payload: object) => ({
    metadata: {
        uuid: `7d${context.randomHex(6)}-0000-4000-8000-${context.randomHex(12)}`,
        type,
        payloadVersion: "1.0",
    },
    payload,
})

/**
 * Sends a notification. With `oauth` the app's token URL is called first, as Booking.com does, and the notification
 * follows from `bookingTried`; without a token URL nothing can be sent. The id is that of the first call.
 */
const notify = (context: Context, type: string, payload: object): SimulationDeliveryId => {
    const { webhookUrl, values } = context.settings
    if (webhookUrl === "") return null
    const body = envelope(context, type, payload)
    if (values.notificationAuth === "basic") return context.emit({ type, payload: body })
    const url = values.tokenUrl ?? ""
    if (url === "") return null
    const form = new URLSearchParams({
        grant_type: "client_credentials",
        client_id: values.notificationClientId ?? "",
        client_secret: values.notificationClientSecret ?? "",
    }).toString()
    return context.emit({
        type: TOKEN_TYPE,
        url,
        headers: { "content-type": "application/x-www-form-urlencoded" },
        payload: { form, notification: body, type },
    })
}

/** What came of one try, as the engine tells it. */
type Tried = Parameters<NonNullable<SimulationVendor["webhookTried"]>>[0]

type Receipt = NonNullable<Tried["receipt"]>

/** The bearer the app's token URL answered, or an empty text. */
const tokenIn = ({ body }: Receipt): string => {
    const answer = bookingJson(Buffer.from(body), ANSWER_MAX)
    const token = isRecord(answer) ? answer.access_token : undefined
    return typeof token === "string" && /^[\x21-\x7E]{1,4000}$/.test(token) ? token : ""
}

/** What follows a try of a webhook: an accepted token call sends the notification it stood before. */
export const bookingTried = ({ event, verdict, receipt }: Tried, context: Context): void => {
    if (!isBookingTokenCall(event.payload) || !verdict.ok || receipt === null) return
    const token = tokenIn(receipt)
    if (token === "") return
    const { notification, type } = event.payload
    context.emit({ type, payload: notification, headers: { authorization: `Bearer ${token}` } })
}

/** Tells the app of a guest's message. */
export const bookingMessageEvent = (
    context: Context,
    conversation: BookingConversation,
    message: BookingMessage,
): SimulationDeliveryId => {
    const reservation = context.state.reservations.find(({ id }) => id === conversation.reservationId)
    return notify(context, BOOKING_NEW_MESSAGE, {
        message_id: message.id,
        message_type: message.type,
        timestamp: message.at,
        reply_to: conversation.propertyParticipantId,
        content: message.text,
        attachment_ids: [],
        attributes: {
            is_redacted: message.isRedacted,
            ...(message.topic === null ? {} : { self_service_topic: message.topic }),
        },
        sender: {
            participant_id: conversation.guestId,
            metadata: {
                name: `${reservation?.guest.givenName ?? ""} ${reservation?.guest.surname ?? ""}`.trim(),
                participant_type: "guest",
            },
        },
        conversation: {
            property_id: String(context.state.propertyId),
            conversation_id: conversation.id,
            conversation_type: "reservation",
            conversation_reference: conversation.reservationId,
        },
    })
}

/** Tells the app that a message was flagged as phishing. */
export const bookingPhishingEvent = (
    context: Context,
    conversation: BookingConversation,
    message: BookingMessage,
): SimulationDeliveryId =>
    notify(context, BOOKING_PHISHING, {
        notificationText: "This message was flagged as a phishing attempt and removed.",
        reservationId: conversation.reservationId,
        messageIdLegacy: message.id,
        messageId: message.id,
    })
