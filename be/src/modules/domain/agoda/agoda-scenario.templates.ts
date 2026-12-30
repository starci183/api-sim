import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { AgodaPlace } from "./agoda-scenario.contracts"
import { AGODA_SCENARIO_WORDS } from "./messages/agoda-scenario.messages"
import { agodaBooks, agodaCancels, agodaReplies, agodaSays, agodaTakes } from "./agoda-scenario.policy"

const { late, booking, cancel } = AGODA_SCENARIO_WORDS

const LATE: ScenarioAt<AgodaPlace> = {
    id: "agoda-late-arrival",
    vendor: "agoda",
    title: late.title,
    summary: late.summary,
    customer: "p-an",
    steps: [
        agodaSays(late.writes, late.message),
        agodaTakes(AGODA_SCENARIO_WORDS.takes),
        agodaReplies(AGODA_SCENARIO_WORDS.replies),
        { wait: 2500 },
        agodaSays(late.thanks, late.thank),
        agodaTakes(AGODA_SCENARIO_WORDS.takes),
    ],
}

const BOOKING: ScenarioAt<AgodaPlace> = {
    id: "agoda-new-booking",
    vendor: "agoda",
    title: booking.title,
    summary: booking.summary,
    customer: "p-binh",
    steps: [
        agodaBooks(booking.books),
        agodaTakes(AGODA_SCENARIO_WORDS.hinted),
        { wait: 2500 },
        agodaSays(booking.asks, booking.question),
        agodaTakes(AGODA_SCENARIO_WORDS.takes),
        agodaReplies(AGODA_SCENARIO_WORDS.replies),
    ],
}

const CANCEL: ScenarioAt<AgodaPlace> = {
    id: "agoda-cancel",
    vendor: "agoda",
    title: cancel.title,
    summary: cancel.summary,
    customer: "p-chi",
    steps: [
        agodaBooks(cancel.books),
        agodaTakes(AGODA_SCENARIO_WORDS.hinted),
        { wait: 2000 },
        agodaCancels(cancel.cancels),
        agodaTakes(AGODA_SCENARIO_WORDS.hinted),
        { wait: 2500 },
        agodaSays(cancel.asks, cancel.question),
        agodaTakes(AGODA_SCENARIO_WORDS.takes),
        agodaReplies(AGODA_SCENARIO_WORDS.replies),
    ],
}

/** The stories at Agoda. */
export const AGODA_SCENARIOS: ScenarioBook = {
    vendor: "agoda",
    scenarios: [LATE, BOOKING, CANCEL],
}
