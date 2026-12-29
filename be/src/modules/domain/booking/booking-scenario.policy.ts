import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { BookingPlace } from "./booking-scenario.contracts"
import type { BookingReservation, BookingReview } from "./booking.contracts"

type Moment = ScenarioMoment<BookingPlace["state"]>

type Step = ScenarioStepAt<BookingPlace>

const APP_TAKES_MS = 10_000
// The app polls: nothing tells it of a reservation or a review.
const APP_POLLS_MS = 60_000

/** The newest reservation of the customer, which is what the story is about. */
export const bookingReservationFor = ({ state, customer }: Moment): BookingReservation | null =>
    state.reservations.findLast(({ profileId }) => profileId === customer) ?? null

/** The newest review of the customer. */
const reviewFor = ({ state, customer }: Moment): BookingReview | null =>
    state.reviews.findLast(({ profileId }) => profileId === customer) ?? null

/** The guest books two nights. */
export const bookingBooks = (title: ScenarioWords): Step => ({
    do: "book",
    title,
    input: ({ customer }) => ({ profileId: customer, nights: 2 }),
})

/** The guest makes their newest reservation three nights long. */
export const bookingChanges = (title: ScenarioWords): Step => ({
    do: "change",
    title,
    input: (moment) => {
        const reservationId = bookingReservationFor(moment)?.id
        return reservationId === undefined ? null : { reservationId, nights: 3 }
    },
})

/** The guest cancels their newest reservation. */
export const bookingCancels = (title: ScenarioWords): Step => ({
    do: "cancel",
    title,
    input: (moment) => {
        const reservationId = bookingReservationFor(moment)?.id
        return reservationId === undefined ? null : { reservationId }
    },
})

/** The guest writes these words about their newest reservation. */
export const bookingSays = (title: ScenarioWords, text: string): Step => ({
    do: "messages",
    title,
    input: (moment) => {
        const reservationId = bookingReservationFor(moment)?.id
        return reservationId === undefined ? null : { reservationId, text }
    },
})

/** The guest reviews the stay. */
export const bookingReviews = (title: ScenarioWords, positive: string): Step => ({
    do: "reviews",
    title,
    input: (moment) => {
        const reservationId = bookingReservationFor(moment)?.id
        return reservationId === undefined ? null : { reservationId, score: 9, positive }
    },
})

/** Booking.com approves the reply the app wrote; passed over when there is none. */
export const bookingApproves = (title: ScenarioWords): Step => ({
    do: "approve-reply",
    title,
    input: (moment) => {
        const review = reviewFor(moment)
        return review?.reply ? { reviewId: review.id } : null
    },
})

/** The app takes the notification of what the guest wrote. */
export const bookingTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** Whether the app has fetched and acknowledged the customer's newest reservation. */
export const bookingIsAcknowledged = (moment: Moment): boolean => bookingReservationFor(moment)?.ackPending === null

/** The app acknowledges the reservation. */
export const bookingAcknowledges = (title: ScenarioWords): Step => ({
    expect: "call",
    what: bookingIsAcknowledged,
    withinMs: APP_POLLS_MS,
    title,
})

/** Whether the property has written about the customer's reservation since something was last done. */
export const bookingHasReplied = (moment: Moment): boolean => {
    const reservationId = bookingReservationFor(moment)?.id
    return moment.state.conversations
        .filter((conversation) => conversation.reservationId === reservationId)
        .some(({ messages }) => messages.some((message) => message.from === "property" && message.at >= moment.since))
}

/** The app writes to the guest. */
export const bookingReplies = (title: ScenarioWords): Step => ({
    expect: "call",
    what: bookingHasReplied,
    withinMs: APP_POLLS_MS,
    title,
})

/** Whether the customer's newest review has a reply of the property. */
export const bookingHasAnswered = (moment: Moment): boolean => Boolean(reviewFor(moment)?.reply)

/** The app replies to the review. */
export const bookingAnswersReview = (title: ScenarioWords): Step => ({
    expect: "call",
    what: bookingHasAnswered,
    withinMs: APP_POLLS_MS,
    title,
})
