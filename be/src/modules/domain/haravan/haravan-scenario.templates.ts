import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { HaravanPlace } from "./haravan-scenario.contracts"
import { HARAVAN_SCENARIO_WORDS } from "./messages/haravan-scenario.messages"
import {
    haravanBuysTheRest,
    haravanCancels,
    haravanMoney,
    haravanOrders,
    haravanTakes,
} from "./haravan-scenario.policy"

const takes = HARAVAN_SCENARIO_WORDS.takes
const { order, soldOut, cancelled, refunded } = HARAVAN_SCENARIO_WORDS

const ORDER: ScenarioAt<HaravanPlace> = {
    id: "haravan-order",
    vendor: "haravan",
    title: order.title,
    summary: order.summary,
    customer: "p-an",
    steps: [haravanOrders(order.orders), haravanTakes(takes)],
}

const SOLD_OUT: ScenarioAt<HaravanPlace> = {
    id: "haravan-sold-out",
    vendor: "haravan",
    title: soldOut.title,
    summary: soldOut.summary,
    customer: "p-binh",
    steps: [haravanBuysTheRest(soldOut.buys), haravanTakes(takes)],
}

const CANCELLED: ScenarioAt<HaravanPlace> = {
    id: "haravan-cancel",
    vendor: "haravan",
    title: cancelled.title,
    summary: cancelled.summary,
    customer: "p-chi",
    steps: [
        haravanOrders(cancelled.orders),
        haravanTakes(takes),
        { wait: 3000 },
        haravanCancels(cancelled.cancels),
        haravanTakes(takes),
    ],
}

const REFUNDED: ScenarioAt<HaravanPlace> = {
    id: "haravan-refund",
    vendor: "haravan",
    title: refunded.title,
    summary: refunded.summary,
    customer: "p-dung",
    steps: [
        haravanOrders(refunded.orders),
        haravanTakes(takes),
        { wait: 2000 },
        haravanMoney("payment", refunded.pays),
        haravanTakes(takes),
        { wait: 3000 },
        haravanMoney("refund", refunded.refunds),
        haravanTakes(takes),
    ],
}

/** The stories at Haravan. */
export const HARAVAN_SCENARIOS: ScenarioBook = {
    vendor: "haravan",
    scenarios: [ORDER, SOLD_OUT, CANCELLED, REFUNDED],
}
