import { BookingErrorCode } from "./errors/booking.error"
import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingConversation, BookingMessage, BookingReservation } from "./booking.contracts"
import { BOOKING_MESSAGES } from "./messages/booking.messages"
import { bookingDayAfter } from "./booking-date.policy"
import { bookingMessageEvent, bookingPhishingEvent } from "./booking-event.policy"
import { isBookingOpen } from "./booking-window.policy"
import { bookingInput, bookingRefused } from "./booking-input.policy"
import { bookingQueueUp, bookingStay } from "./booking-stay.policy"
import {
    bookingApproveSchema,
    bookingBookSchema,
    bookingCancelSchema,
    bookingChangeSchema,
    bookingFlagSchema,
    bookingGuestAnswerSchema,
    bookingReviewAnswerSchema,
    bookingMessageSchema,
    bookingReviewSchema,
} from "./booking.schema"

const DAYS_AHEAD = 10
const FIRST_RESERVATION = 4_100_200_300

type Context = SimulationContext<BookingStore>

const words = (key: string): string => BOOKING_MESSAGES.vi[key] ?? ""

const sent = (ids: ReadonlyArray<string | null>): Array<string> => ids.filter((id): id is string => id !== null)

const reservationIn = (context: Context, id: string): BookingReservation => {
    const found = context.state.reservations.find((one) => one.id === id)
    if (!found) throw bookingRefused("There is no reservation with this number.", BookingErrorCode.ReservationMissing)
    return found
}

const conversationIn = (context: Context, reservationId: string): BookingConversation => {
    const found = context.state.conversations.find((one) => one.reservationId === reservationId)
    if (!found)
        throw bookingRefused("There is no conversation for this reservation.", BookingErrorCode.ConversationMissing)
    return found
}

const book = (input: unknown, context: Context) => {
    const shape = '{"profileId": text, "daysAhead"?: number, "nights"?: number}'
    const { profileId, daysAhead = DAYS_AHEAD, nights = 1 } = bookingInput(input, bookingBookSchema, shape)
    const profile = context.profiles.find(({ id }) => id === profileId)
    if (!profile) throw bookingRefused("There is no such profile.", BookingErrorCode.ProfileMissing)
    const id = String(context.nextNumber("reservation", FIRST_RESERVATION))
    const stay = {
        profileId,
        name: profile.name,
        at: context.now(),
        id,
        daysAhead,
        nights,
        room: words("seed.roomRiver"),
    }
    const [reservation, conversation] = bookingStay(stay, context.state.propertyId)
    context.state.reservations.push(reservation)
    context.state.conversations.push(conversation)
    bookingQueueUp(context, reservation, "new")
    return { deliveryIds: [], result: reservation }
}

const change = (input: unknown, context: Context) => {
    const { reservationId, nights } = bookingInput(
        input,
        bookingChangeSchema,
        '{"reservationId": text, "nights": number}',
    )
    const reservation = reservationIn(context, reservationId)
    if (reservation.status === "cancelled")
        throw bookingRefused("This reservation is cancelled.", BookingErrorCode.ReservationCancelled)
    const arrival = new Date(reservation.room.arrival)
    reservation.room.departure = bookingDayAfter(arrival, nights)
    reservation.status = "modified"
    // A reservation the app has not taken yet stays among the new ones, with what it holds now.
    bookingQueueUp(context, reservation, reservation.ackPending === "new" ? "new" : "modify")
    return { deliveryIds: [], result: reservation }
}

const cancel = (input: unknown, context: Context) => {
    const { reservationId } = bookingInput(input, bookingCancelSchema, '{"reservationId": text}')
    const reservation = reservationIn(context, reservationId)
    if (reservation.status === "cancelled")
        throw bookingRefused("This reservation is cancelled.", BookingErrorCode.ReservationCancelled)
    reservation.status = "cancelled"
    bookingQueueUp(context, reservation, "modify")
    return { deliveryIds: [], result: reservation }
}

const messages = (input: unknown, context: Context) => {
    const shape = '{"reservationId": text, "text": text, "topic"?: text}'
    const { reservationId, text, topic } = bookingInput(input, bookingMessageSchema, shape)
    reservationIn(context, reservationId)
    const conversation = conversationIn(context, reservationId)
    const message: BookingMessage = {
        id: `c0de${context.randomHex(4)}-0000-4000-8000-${context.randomHex(12)}`,
        from: "guest",
        type: topic === undefined ? "free_text" : "self_service_event",
        text,
        at: context.now().toISOString(),
        isRedacted: false,
        topic: topic ?? null,
        isQueued: true,
        deliveryId: null,
    }
    conversation.messages.push(message)
    message.deliveryId = bookingMessageEvent(context, conversation, message)
    return { deliveryIds: sent([message.deliveryId]), result: message }
}

const flag = (input: unknown, context: Context) => {
    const { messageId } = bookingInput(input, bookingFlagSchema, '{"messageId": text}')
    const conversation = context.state.conversations.find(({ messages }) => messages.some(({ id }) => id === messageId))
    const message = conversation?.messages.find(({ id }) => id === messageId)
    if (!conversation || !message)
        throw bookingRefused("There is no message with this id.", BookingErrorCode.MessageMissing)
    if (message.isRedacted) return { deliveryIds: [], result: message }
    message.isRedacted = true
    return { deliveryIds: sent([bookingPhishingEvent(context, conversation, message)]), result: message }
}

const review = (input: unknown, context: Context) => {
    const shape = '{"reservationId": text, "score": 1..10, "headline"?: text, "positive"?: text, "negative"?: text}'
    const body = bookingInput(input, bookingReviewSchema, shape)
    const reservation = reservationIn(context, body.reservationId)
    if (context.state.reviews.some(({ reservationId }) => reservationId === reservation.id))
        throw bookingRefused("This stay has a review already.", BookingErrorCode.StayReviewed)
    const { headline = "", positive = "", negative = "" } = body
    const at = context.now().toISOString()
    const made = {
        id: `sim${context.randomHex(8)}`,
        title: `${reservation.guest.surname} ${reservation.guest.givenName}, ${body.score}/10`,
        reservationId: reservation.id,
        profileId: reservation.profileId,
        createdAt: at,
        changedAt: at,
        score: body.score,
        content: headline + positive + negative === "" ? null : { language: "vi", headline, positive, negative },
        reply: null,
    }
    context.state.reviews.push(made)
    return { deliveryIds: [], result: made }
}

const approve = (input: unknown, context: Context) => {
    const { reviewId } = bookingInput(input, bookingApproveSchema, '{"reviewId": text}')
    const found = context.state.reviews.find(({ id }) => id === reviewId)
    if (!found?.reply) throw bookingRefused("This review has no reply to approve.", BookingErrorCode.ReplyMissing)
    found.reply.isApproved = true
    found.changedAt = context.now().toISOString()
    return { deliveryIds: [], result: found }
}

/** A person of the property writes by hand, in the hotel app; the app under test reads it as any other message. */
const answerGuest = (input: unknown, context: Context) => {
    const shape = '{"reservationId": text, "text": text}'
    const { reservationId, text } = bookingInput(input, bookingGuestAnswerSchema, shape)
    const reservation = reservationIn(context, reservationId)
    const conversation = conversationIn(context, reservationId)
    if (!isBookingOpen(reservation, conversation, context.now()))
        throw bookingRefused("The conversation is read only.", BookingErrorCode.ConversationClosed)
    const message: BookingMessage = {
        id: `c0de${context.randomHex(4)}-0000-4000-8000-${context.randomHex(12)}`,
        from: "property",
        type: "free_text",
        text,
        at: context.now().toISOString(),
        isRedacted: false,
        topic: null,
        // guess: whether `/messages/latest` holds what the property wrote in its own app is not documented
        isQueued: true,
        deliveryId: null,
    }
    conversation.messages.push(message)
    return { deliveryIds: [], result: message }
}

/** A person of the property replies to a review by hand; the reply waits for Booking.com's check. */
const answerReview = (input: unknown, context: Context) => {
    const { reviewId, text } = bookingInput(input, bookingReviewAnswerSchema, '{"reviewId": text, "text": text}')
    const found = context.state.reviews.find(({ id }) => id === reviewId)
    if (!found) throw bookingRefused("There is no review with this id.", BookingErrorCode.ReviewMissing)
    if (found.content === null)
        throw bookingRefused("A review with scores only cannot be answered.", BookingErrorCode.ReviewWordless)
    if (found.reply) throw bookingRefused("This review has a reply already.", BookingErrorCode.ReviewReplied)
    const at = context.now().toISOString()
    found.reply = { text, at, isApproved: false }
    found.changedAt = at
    return { deliveryIds: [], result: found }
}

/** What the person at the screen does at Booking.com. */
export const BOOKING_ACTIONS: ReadonlyArray<SimulationAction<BookingStore>> = [
    {
        name: "book",
        summary: "A guest books a room; the reservation waits for the app to fetch and acknowledge it.",
        input: bookingBookSchema,
        example: { profileId: "p-an", daysAhead: 10, nights: 1 },
        run: book,
    },
    {
        name: "change",
        summary: "A guest changes the number of nights of a reservation.",
        input: bookingChangeSchema,
        example: { reservationId: "4100200300", nights: 2 },
        run: change,
    },
    {
        name: "cancel",
        summary: "A guest cancels a reservation.",
        input: bookingCancelSchema,
        example: { reservationId: "4100200300" },
        run: cancel,
    },
    {
        name: "messages",
        summary: "A guest writes to the property about a reservation.",
        input: bookingMessageSchema,
        example: { reservationId: "4100200300", text: BOOKING_MESSAGES.vi["example.message"] ?? "" },
        run: messages,
    },
    {
        name: "flag-phishing",
        summary: "Booking.com flags a message as phishing and removes its words.",
        input: bookingFlagSchema,
        example: { messageId: "the id of a message" },
        run: flag,
    },
    {
        name: "reviews",
        summary: "A guest reviews a stay, with words or with a score only.",
        input: bookingReviewSchema,
        example: { reservationId: "4100200300", score: 9 },
        run: review,
    },
    {
        name: "approve-reply",
        summary: "Booking.com approves the property's reply, so that it shows on the review.",
        input: bookingApproveSchema,
        example: { reviewId: "the id of a review with a reply" },
        run: approve,
    },
    {
        name: "answer-guest",
        summary: "A person of the property writes to the guest in the hotel app.",
        input: bookingGuestAnswerSchema,
        example: { reservationId: "4100200300", text: BOOKING_MESSAGES.vi["example.answer"] ?? "" },
        run: answerGuest,
    },
    {
        name: "answer-review",
        summary: "A person of the property replies to a review in the hotel app.",
        input: bookingReviewAnswerSchema,
        example: { reviewId: "the id of a review with words", text: BOOKING_MESSAGES.vi["example.answer"] ?? "" },
        run: answerReview,
    },
]
