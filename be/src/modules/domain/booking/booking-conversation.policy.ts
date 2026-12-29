import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingConversation } from "./booking.contracts"
import { bookingData, bookingFailure } from "./booking-answer.policy"
import { bookingRoute } from "./booking-auth.policy"
import { bookingJson } from "./booking-body.policy"
import { bookingPage, bookingPageStart, bookingVersion, conversationOf, lastActivity } from "./booking-message.policy"
import { isBookingOpen } from "./booking-window.policy"

const BASE = "/messaging/properties/:property/conversations"
const BODY_MAX = 65_536
const CONTENT_MAX = 10_000

type Context = SimulationContext<BookingStore>

const found = (
    context: Context,
    chat: BookingConversation | undefined,
    request: SimulationRequest,
): SimulationResponse => {
    const at = context.now()
    if (!chat) return bookingFailure(404, "Conversation not found", at)
    const { page, next } = bookingPage(chat.messages.toReversed(), bookingPageStart(request))
    const conversation = conversationOf(context.state, chat, page, bookingVersion(request), at)
    return bookingData(at, { ok: "true", conversation, next_page_id: next })
}

const list = (request: SimulationRequest, context: Context): SimulationResponse => {
    const { state } = context
    const sorted = state.conversations.toSorted((left, right) =>
        lastActivity(state, right).localeCompare(lastActivity(state, left)),
    )
    const { page, next } = bookingPage(sorted, bookingPageStart(request))
    const conversations = page.map((chat) =>
        conversationOf(state, chat, chat.messages.slice(-1), bookingVersion(request), context.now()),
    )
    return bookingData(context.now(), { ok: "true", conversations, next_page_id: next })
}

const one = (request: SimulationRequest, context: Context): SimulationResponse =>
    found(
        context,
        context.state.conversations.find(({ id }) => id === request.params.conversation),
        request,
    )

const byType = (request: SimulationRequest, context: Context): SimulationResponse => {
    // Request to book is not simulated, so only reservations have a conversation.
    const reference = request.params.type === "reservation" ? request.query.get("conversation_reference") : null
    return found(
        context,
        context.state.conversations.find(({ reservationId }) => reservationId === reference),
        request,
    )
}

const contentOf = (rawBody: Buffer): string => {
    const body = bookingJson(rawBody, BODY_MAX)
    const message = isRecord(body) ? body.message : undefined
    const content = isRecord(message) ? message.content : undefined
    return typeof content === "string" && content.length <= CONTENT_MAX ? content : ""
}

const send = (request: SimulationRequest, context: Context): SimulationResponse => {
    const at = context.now()
    const chat = context.state.conversations.find(({ id }) => id === request.params.conversation)
    const reservation = context.state.reservations.find(({ id }) => id === chat?.reservationId)
    if (!chat || !reservation) return bookingFailure(404, "Conversation not found", at)
    const content = contentOf(request.rawBody)
    if (content === "") return bookingFailure(400, "message.content is required", at)
    // guess: the answer to a message after the send window is not documented
    if (!isBookingOpen(reservation, chat, at)) return bookingFailure(403, "The conversation is read only", at)
    const id = `c0de${context.randomHex(4)}-0000-4000-8000-${context.randomHex(12)}`
    chat.messages.push({
        id,
        from: "property",
        type: "free_text",
        text: content,
        at: at.toISOString(),
        isRedacted: false,
        topic: null,
        isQueued: false,
        deliveryId: null,
    })
    return bookingData(at, { ok: "true", message_id: id, guest_has_account: true })
}

/** The conversations of a property. The type route stands first, or `type` would be read as a conversation id. */
export const BOOKING_CONVERSATION_ROUTES: ReadonlyArray<SimulationRoute<BookingStore>> = [
    bookingRoute("GET", BASE, list),
    bookingRoute("GET", `${BASE}/type/:type`, byType),
    bookingRoute("GET", `${BASE}/:conversation`, one),
    bookingRoute("POST", `${BASE}/:conversation`, send),
]
