import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { ExpediaState } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import { EXPEDIA_MESSAGES } from "./messages/expedia.messages"
import {
    expediaBookSchema,
    expediaMessageSchema,
    expediaModerateSchema,
    expediaModifySchema,
    expediaRespondSchema,
    expediaReservationSchema,
    expediaReviewIdSchema,
    expediaReviewSchema,
} from "./expedia.schema"
import { postMessage } from "./expedia-chat.policy"
import { expediaInput, expediaRefused } from "./expedia-input.policy"
import {
    bookStay,
    cancelStay,
    dayAfter,
    living,
    nightsOf,
    notifyReservation,
    reservationOf,
} from "./expedia-reservation.policy"
import { approveReview, moderateResponse, respondToReview, submitReview } from "./expedia-review.policy"
import { EXPEDIA_SAMPLE_REVIEWS } from "./expedia-seed.policy"
import { EXPEDIA_EVENTS, notify } from "./expedia-webhook.policy"

type Context = SimulationContext<ExpediaState>

const done = (result: unknown, ...ids: ReadonlyArray<string | null>) => ({
    deliveryIds: ids.filter((id): id is string => id !== null),
    result,
})

const ONE_RESERVATION = '{"reservationId": text}'

const sample = (key: string): string => EXPEDIA_MESSAGES.vi[key] ?? ""

const book = (input: unknown, context: Context) => {
    const shape = '{"profileId": text, "arrival"?: YYYY-MM-DD, "nights"?: number, "adults"?: number}'
    const reservation = bookStay(context, expediaInput(input, expediaBookSchema, shape))
    const deliveryId = notifyReservation(context, reservation, "BOOKED")
    const posted = postMessage(context, reservation, { fromRole: "TRAVELER", type: "BOOKING", body: "" })
    return done(reservation, deliveryId, posted.deliveryId)
}

const modify = (input: unknown, context: Context) => {
    const shape = '{"reservationId": text, "arrival"?: YYYY-MM-DD, "nights"?: number, "adults"?: number}'
    const body = expediaInput(input, expediaModifySchema, shape)
    const reservation = living(reservationOf(context, body.reservationId))
    const nights = body.nights ?? nightsOf(reservation)
    reservation.checkInDate = body.arrival ?? reservation.checkInDate
    reservation.checkOutDate = dayAfter(reservation.checkInDate, nights)
    reservation.adultCount = body.adults ?? reservation.adultCount
    return done(reservation, notifyReservation(context, reservation, "MODIFIED"))
}

const cancel = (input: unknown, context: Context) => {
    const { reservationId } = expediaInput(input, expediaReservationSchema, ONE_RESERVATION)
    const reservation = reservationOf(context, reservationId)
    return done(reservation, cancelStay(context, reservation))
}

const confirm = (input: unknown, context: Context) => {
    const { reservationId } = expediaInput(input, expediaReservationSchema, ONE_RESERVATION)
    const reservation = reservationOf(context, reservationId)
    reservation.confirmationCode = `SIM${reservation.id.slice(-6)}`
    return done(reservation)
}

const checkIn = (input: unknown, context: Context) => {
    const { reservationId } = expediaInput(input, expediaReservationSchema, ONE_RESERVATION)
    const reservation = living(reservationOf(context, reservationId))
    reservation.checkedInAt = context.now().toISOString()
    return done(reservation)
}

const requestWaiver = (input: unknown, context: Context) => {
    const { reservationId } = expediaInput(input, expediaReservationSchema, ONE_RESERVATION)
    const reservation = living(reservationOf(context, reservationId))
    if (reservation.businessModel !== "EXPEDIA_COLLECT")
        throw expediaRefused("Only Expedia Collect reservations take a waiver.", ExpediaErrorCode.NotAllowed)
    reservation.waiverToken = context.randomHex(48)
    const deliveryId = notify(context, EXPEDIA_EVENTS.waiverRequested, {
        property_id: context.state.propertyId,
        reservation_id: reservation.id,
        waiver_token: reservation.waiverToken,
    })
    return done(reservation, deliveryId)
}

const message = (input: unknown, context: Context) => {
    const shape = '{"reservationId": text, "text": text, "sender"?: traveler|property}'
    const body = expediaInput(input, expediaMessageSchema, shape)
    const fromRole = body.sender === "property" ? "SUPPLIER" : "TRAVELER"
    const posted = postMessage(context, reservationOf(context, body.reservationId), {
        fromRole,
        type: "FREE_TEXT",
        body: body.text,
    })
    return done(posted.message, posted.deliveryId)
}

const review = (input: unknown, context: Context) => {
    const shape = '{"reservationId": text, "rating": 1-5, "title": text, "text": text}'
    const reviewed = submitReview(context, expediaInput(input, expediaReviewSchema, shape))
    return done(reviewed.review, reviewed.deliveryId)
}

const approve = (input: unknown, context: Context) => {
    const { reviewId } = expediaInput(input, expediaReviewIdSchema, '{"reviewId": text}')
    const approved = approveReview(context, reviewId)
    return done(approved.review, approved.deliveryId)
}

const respond = (input: unknown, context: Context) => {
    const body = expediaInput(input, expediaRespondSchema, '{"reviewId": text, "text": text}')
    return done(respondToReview(context, body.reviewId, { body: body.text, locale: "vi-VN" }))
}

const moderate = (input: unknown, context: Context) => {
    const shape = '{"reviewId": text, "decision": approve|reject}'
    const body = expediaInput(input, expediaModerateSchema, shape)
    const moderated = moderateResponse(context, body.reviewId, body.decision === "approve")
    return done(moderated.review, moderated.deliveryId)
}

const SAMPLE_ID = "2187114000"
const SAMPLE_PAST = "2187114001"

/** What the traveler, Expedia and a person of the property do. */
export const EXPEDIA_ACTIONS: ReadonlyArray<SimulationAction<ExpediaState>> = [
    {
        name: "book",
        summary: "A traveler books a room of the property on Expedia.",
        input: expediaBookSchema,
        example: { profileId: "p-an", nights: 1, adults: 2 },
        run: book,
    },
    {
        name: "modify",
        summary: "The traveler changes the dates or the number of adults of a reservation.",
        input: expediaModifySchema,
        example: { reservationId: SAMPLE_ID, nights: 2 },
        run: modify,
    },
    {
        name: "cancel",
        summary: "The traveler cancels a reservation.",
        input: expediaReservationSchema,
        example: { reservationId: SAMPLE_ID },
        run: cancel,
    },
    {
        name: "request-waiver",
        summary: "The traveler asks to cancel without the penalty.",
        input: expediaReservationSchema,
        example: { reservationId: SAMPLE_ID },
        run: requestWaiver,
    },
    {
        name: "confirm",
        summary: "A person of the property confirms the latest notice of a reservation in the partner portal.",
        input: expediaReservationSchema,
        example: { reservationId: SAMPLE_ID },
        run: confirm,
    },
    {
        name: "check-in",
        summary: "A person of the property marks the traveler as checked in.",
        input: expediaReservationSchema,
        example: { reservationId: SAMPLE_ID },
        run: checkIn,
    },
    {
        name: "message",
        summary: "The traveler, or a person of the property, writes into the thread of a reservation.",
        input: expediaMessageSchema,
        example: { reservationId: SAMPLE_ID, text: sample("example.message") },
        run: message,
    },
    {
        name: "review",
        summary: "The traveler reviews a stay.",
        input: expediaReviewSchema,
        example: {
            reservationId: SAMPLE_PAST,
            rating: 4,
            title: sample("example.reviewTitle"),
            text: sample("example.review"),
        },
        run: review,
    },
    {
        name: "approve-review",
        summary: "Expedia approves a review that waits.",
        input: expediaReviewIdSchema,
        example: { reviewId: EXPEDIA_SAMPLE_REVIEWS.pending },
        run: approve,
    },
    {
        name: "respond",
        summary: "A person of the property answers an approved review.",
        input: expediaRespondSchema,
        example: { reviewId: EXPEDIA_SAMPLE_REVIEWS.open, text: sample("example.response") },
        run: respond,
    },
    {
        name: "moderate-response",
        summary: "Expedia approves or rejects the property's answer to a review.",
        input: expediaModerateSchema,
        example: { reviewId: EXPEDIA_SAMPLE_REVIEWS.answered, decision: "approve" },
        run: moderate,
    },
]
