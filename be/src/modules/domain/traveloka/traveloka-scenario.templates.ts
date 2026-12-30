import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { TravelokaPlace } from "./traveloka-scenario.contracts"
import { TRAVELOKA_SCENARIO_WORDS } from "./messages/traveloka-scenario.messages"
import {
    travelokaBooks,
    travelokaCancels,
    travelokaChanges,
    travelokaCloses,
    travelokaLooks,
    travelokaTakes,
} from "./traveloka-scenario.policy"

const { stay, change, cancel, soldOut } = TRAVELOKA_SCENARIO_WORDS
const books = TRAVELOKA_SCENARIO_WORDS.books
const takes = TRAVELOKA_SCENARIO_WORDS.takes

const STAY: ScenarioAt<TravelokaPlace> = {
    id: "traveloka-book",
    vendor: "traveloka",
    title: stay.title,
    summary: stay.summary,
    customer: "p-an",
    steps: [
        travelokaLooks(stay.looks, "501"),
        travelokaTakes(stay.answers),
        { wait: 2500 },
        travelokaBooks(books, "501"),
        travelokaTakes(takes),
    ],
}

const CHANGE: ScenarioAt<TravelokaPlace> = {
    id: "traveloka-change-dates",
    vendor: "traveloka",
    title: change.title,
    summary: change.summary,
    customer: "p-binh",
    steps: [
        travelokaBooks(books, "501"),
        travelokaTakes(takes),
        { wait: 3000 },
        travelokaChanges(change.changes, 3),
        travelokaTakes(change.takes),
    ],
}

const CANCEL: ScenarioAt<TravelokaPlace> = {
    id: "traveloka-cancel",
    vendor: "traveloka",
    title: cancel.title,
    summary: cancel.summary,
    customer: "p-chi",
    steps: [
        travelokaBooks(books, "501"),
        travelokaTakes(takes),
        { wait: 3000 },
        travelokaCancels(cancel.cancels),
        travelokaTakes(cancel.takes),
    ],
}

const SOLD_OUT: ScenarioAt<TravelokaPlace> = {
    id: "traveloka-sold-out",
    vendor: "traveloka",
    title: soldOut.title,
    summary: soldOut.summary,
    customer: "p-dung",
    steps: [
        travelokaBooks(books, "502"),
        travelokaTakes(takes),
        travelokaCloses(soldOut.closes, "502"),
        { wait: 3000 },
        travelokaLooks(soldOut.looks, "502"),
        travelokaTakes(soldOut.answers),
    ],
}

/** The stories at Traveloka. */
export const TRAVELOKA_SCENARIOS: ScenarioBook = {
    vendor: "traveloka",
    scenarios: [STAY, CHANGE, CANCEL, SOLD_OUT],
}
