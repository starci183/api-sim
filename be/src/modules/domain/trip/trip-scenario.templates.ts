import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { TripPlace } from "./trip-scenario.contracts"
import { TRIP_SCENARIO_WORDS } from "./messages/trip-scenario.messages"
import {
    tripBooks,
    tripCancels,
    tripChanges,
    tripReplies,
    tripResends,
    tripSays,
    tripTakes,
} from "./trip-scenario.policy"

const { stay, change, cancel, resend } = TRIP_SCENARIO_WORDS
const books = TRIP_SCENARIO_WORDS.books
const takes = TRIP_SCENARIO_WORDS.takes

const STAY: ScenarioAt<TripPlace> = {
    id: "trip-book",
    vendor: "trip",
    title: stay.title,
    summary: stay.summary,
    customer: "p-an",
    steps: [
        tripBooks(books),
        tripTakes(takes),
        { wait: 2500 },
        tripSays(stay.asks, stay.question),
        tripTakes(stay.hears),
        tripReplies(stay.replies),
    ],
}

const CHANGE: ScenarioAt<TripPlace> = {
    id: "trip-change-dates",
    vendor: "trip",
    title: change.title,
    summary: change.summary,
    customer: "p-binh",
    steps: [
        tripBooks(books),
        tripTakes(takes),
        { wait: 3000 },
        tripChanges(change.changes, 3),
        tripTakes(change.takes),
    ],
}

const CANCEL: ScenarioAt<TripPlace> = {
    id: "trip-cancel",
    vendor: "trip",
    title: cancel.title,
    summary: cancel.summary,
    customer: "p-chi",
    steps: [tripBooks(books), tripTakes(takes), { wait: 3000 }, tripCancels(cancel.cancels), tripTakes(cancel.takes)],
}

const RESEND: ScenarioAt<TripPlace> = {
    id: "trip-resend",
    vendor: "trip",
    title: resend.title,
    summary: resend.summary,
    customer: "p-dung",
    steps: [tripBooks(books), tripTakes(takes), { wait: 2000 }, tripResends(resend.resends), tripTakes(resend.takes)],
}

/** The stories at Trip.com. */
export const TRIP_SCENARIOS: ScenarioBook = {
    vendor: "trip",
    scenarios: [STAY, CHANGE, CANCEL, RESEND],
}
