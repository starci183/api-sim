import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { ExpediaPlace } from "./expedia-scenario.contracts"
import { EXPEDIA_SCENARIO_WORDS } from "./messages/expedia-scenario.messages"
import {
    expediaBooks,
    expediaCancels,
    expediaConfirms,
    expediaReplies,
    expediaSays,
    expediaTakes,
} from "./expedia-scenario.policy"

const { late, booking, cancel } = EXPEDIA_SCENARIO_WORDS

const LATE: ScenarioAt<ExpediaPlace> = {
    id: "expedia-late-arrival",
    vendor: "expedia",
    title: late.title,
    summary: late.summary,
    customer: "p-an",
    steps: [
        expediaSays(late.writes, late.message),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.takes),
        expediaReplies(EXPEDIA_SCENARIO_WORDS.replies),
        { wait: 2500 },
        expediaSays(late.thanks, late.thank),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.takes),
    ],
}

const BOOKING: ScenarioAt<ExpediaPlace> = {
    id: "expedia-new-booking",
    vendor: "expedia",
    title: booking.title,
    summary: booking.summary,
    customer: "p-binh",
    steps: [
        expediaBooks(booking.books),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.hinted),
        expediaConfirms(booking.confirms),
        { wait: 2500 },
        expediaSays(booking.asks, booking.question),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.takes),
        expediaReplies(EXPEDIA_SCENARIO_WORDS.replies),
    ],
}

const CANCEL: ScenarioAt<ExpediaPlace> = {
    id: "expedia-cancel",
    vendor: "expedia",
    title: cancel.title,
    summary: cancel.summary,
    customer: "p-chi",
    steps: [
        expediaBooks(cancel.books),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.hinted),
        { wait: 2000 },
        expediaCancels(cancel.cancels),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.hinted),
        { wait: 2500 },
        expediaSays(cancel.asks, cancel.question),
        expediaTakes(EXPEDIA_SCENARIO_WORDS.takes),
        expediaReplies(EXPEDIA_SCENARIO_WORDS.replies),
    ],
}

/** The stories at Expedia. */
export const EXPEDIA_SCENARIOS: ScenarioBook = {
    vendor: "expedia",
    scenarios: [LATE, BOOKING, CANCEL],
}
