import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { AgodaPlace } from "./agoda-scenario.contracts"
import { AGODA_SCENARIO_WORDS } from "./messages/agoda-scenario.messages"
import { agodaBooks, agodaCancels, agodaReplies, agodaSays, agodaTakes } from "./agoda-scenario.policy"

const { takes, hinted, replies, late, booking, cancel } = AGODA_SCENARIO_WORDS

const LATE: ScenarioAt<AgodaPlace> = {
    id: "agoda-late-arrival",
    vendor: "agoda",
    title: late.title,
    summary: late.summary,
    customer: "p-an",
    steps: [
        agodaSays(late.writes, late.message),
        agodaTakes(takes),
        agodaReplies(replies),
        { wait: 2500 },
        agodaSays(late.thanks, late.thank),
        agodaTakes(takes),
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
        agodaTakes(hinted),
        { wait: 2500 },
        agodaSays(booking.asks, booking.question),
        agodaTakes(takes),
        agodaReplies(replies),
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
        agodaTakes(hinted),
        { wait: 2000 },
        agodaCancels(cancel.cancels),
        agodaTakes(hinted),
        { wait: 2500 },
        agodaSays(cancel.asks, cancel.question),
        agodaTakes(takes),
        agodaReplies(replies),
    ],
}

/** The stories at Agoda. */
export const AGODA_SCENARIOS: ScenarioBook = {
    vendor: "agoda",
    scenarios: [LATE, BOOKING, CANCEL],
}
