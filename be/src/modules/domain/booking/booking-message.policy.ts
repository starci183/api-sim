import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingConversation, BookingMessage } from "./booking.contracts"
import { isBookingOpen } from "./booking-window.policy"

const PAGE = 50
const WITH_TYPES = 1.2
const WITH_REDACTION = 1.3
const REMOVED = "This message was deleted"

/** The message version a call asks for; `1.0` when it says none. */
export const bookingVersion = ({ headers }: SimulationRequest): number =>
    Number.parseFloat(headers["accept-version"] ?? "") || 1

/** Which page a call asks for; the first without a readable `page_id`. */
export const bookingPageStart = ({ query }: SimulationRequest): number => {
    const start = Number(query.get("page_id") ?? "0")
    return Number.isSafeInteger(start) && start > 0 ? start : 0
}

/** One page of a list. */
export interface BookingPage<Item> {
    /** The items of the page. */
    readonly page: ReadonlyArray<Item>
    /** The `page_id` of the next one, or null on the last. */
    readonly next: string | null
}

/** One page of a list, newest first, and the id of the next one. */
export const bookingPage = <Item>(items: ReadonlyArray<Item>, start: number): BookingPage<Item> => ({
    page: items.slice(start, start + PAGE),
    next: start + PAGE < items.length ? String(start + PAGE) : null,
})

/** One message as the conversation calls answer it at this version. */
const messageOf = (conversation: BookingConversation, message: BookingMessage, version: number) => {
    const extra = {
        ...(message.topic === null ? {} : { self_service_topic: message.topic }),
        ...(version >= WITH_REDACTION ? { is_redacted: message.isRedacted } : {}),
    }
    return {
        message_id: message.id,
        ...(version >= WITH_TYPES ? { message_type: message.type, attributes: extra } : {}),
        timestamp: message.at,
        sender_id: message.from === "guest" ? conversation.guestId : conversation.propertyParticipantId,
        content: message.isRedacted ? REMOVED : message.text,
        attachment_ids: [],
    }
}

/** A conversation with the given messages, as the calls answer it. */
export const conversationOf = (
    state: BookingStore,
    conversation: BookingConversation,
    messages: ReadonlyArray<BookingMessage>,
    version: number,
    now: Date,
): Readonly<Record<string, unknown>> => {
    const reservation = state.reservations.find(({ id }) => id === conversation.reservationId)
    const guest = reservation ? `${reservation.guest.givenName} ${reservation.guest.surname}` : ""
    return {
        conversation_id: conversation.id,
        conversation_type: "reservation",
        conversation_reference: conversation.reservationId,
        access: reservation && isBookingOpen(reservation, conversation, now) ? "read_write" : "read_only",
        participants: [
            {
                participant_id: conversation.guestId,
                metadata: { type: "guest", ...(version >= WITH_TYPES ? { name: guest } : {}) },
            },
            {
                participant_id: conversation.propertyParticipantId,
                metadata: { type: "property", id: state.propertyId },
            },
        ],
        messages: messages.map((message) => messageOf(conversation, message, version)),
    }
}

/** The instant of the last thing that happened in a conversation. */
export const lastActivity = (state: BookingStore, conversation: BookingConversation): string =>
    conversation.messages.at(-1)?.at ??
    state.reservations.find(({ id }) => id === conversation.reservationId)?.createdAt ??
    ""
