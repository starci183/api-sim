import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { BookingPlace } from "./booking-scenario.contracts"
import type { BookingStore } from "./booking-store.contracts"
import { BOOKING_SCENARIO_WORDS } from "./messages/booking-scenario.messages"
import {
    bookingAcknowledges,
    bookingAnswersReview,
    bookingApproves,
    bookingBooks,
    bookingCancels,
    bookingChanges,
    bookingReplies,
    bookingReviews,
    bookingSays,
    bookingTakes,
} from "./booking-scenario.policy"

const { arrival, dates, cancel, stay } = BOOKING_SCENARIO_WORDS

const ARRIVAL: ScenarioAt<BookingPlace> = {
    id: "booking-new",
    vendor: "booking",
    title: arrival.title,
    summary: arrival.summary,
    customer: "p-dung",
    steps: [bookingBooks(BOOKING_SCENARIO_WORDS.books), bookingAcknowledges(BOOKING_SCENARIO_WORDS.acknowledges)],
}

const DATES: ScenarioAt<BookingPlace> = {
    id: "booking-dates",
    vendor: "booking",
    title: dates.title,
    summary: dates.summary,
    customer: "p-chi",
    steps: [
        bookingBooks(BOOKING_SCENARIO_WORDS.books),
        bookingAcknowledges(BOOKING_SCENARIO_WORDS.acknowledges),
        { wait: 2500 },
        bookingChanges(dates.changes),
        bookingAcknowledges(dates.again),
    ],
}

const CANCEL: ScenarioAt<BookingPlace> = {
    id: "booking-cancel",
    vendor: "booking",
    title: cancel.title,
    summary: cancel.summary,
    customer: "p-binh",
    steps: [
        bookingBooks(BOOKING_SCENARIO_WORDS.books),
        bookingAcknowledges(BOOKING_SCENARIO_WORDS.acknowledges),
        { wait: 2500 },
        bookingCancels(cancel.cancels),
        bookingAcknowledges(cancel.again),
    ],
}

const STAY: ScenarioAt<BookingPlace> = {
    id: "booking-stay",
    vendor: "booking",
    title: stay.title,
    summary: stay.summary,
    customer: "p-em",
    steps: [
        bookingBooks(BOOKING_SCENARIO_WORDS.books),
        bookingAcknowledges(BOOKING_SCENARIO_WORDS.acknowledges),
        { wait: 2000 },
        bookingSays(stay.asks, stay.question),
        bookingTakes(BOOKING_SCENARIO_WORDS.takes),
        bookingReplies(stay.replies),
        { wait: 3000 },
        bookingReviews(stay.reviews, stay.liked),
        bookingAnswersReview(stay.answers),
        { wait: 2000 },
        bookingApproves(stay.approves),
    ],
}

/** The stories at Booking.com. */
export const BOOKING_SCENARIOS: ScenarioBook<BookingStore> = {
    vendor: "booking",
    scenarios: [ARRIVAL, DATES, CANCEL, STAY],
    // An app that only polls needs no webhook address: one that asked for a token is there.
    isConnected: ({ state, webhookUrl }) => webhookUrl !== "" || state.tokens.length > 0,
}
