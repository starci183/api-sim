import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { MisaPlace } from "./misa-scenario.contracts"
import { MISA_SCENARIO_WORDS } from "./messages/misa-scenario.messages"
import { misaAppSends, misaBooks, misaBreaksNext, misaCallsBack, misaRefuses } from "./misa-scenario.policy"

const { booked, refused, declined } = MISA_SCENARIO_WORDS

const BOOKED: ScenarioAt<MisaPlace> = {
    id: "misa-booked",
    vendor: "misa",
    title: booked.title,
    summary: booked.summary,
    customer: "p-an",
    steps: [
        misaAppSends(MISA_SCENARIO_WORDS.sends),
        misaCallsBack(booked.callback),
        { wait: 3000 },
        misaBooks(booked.books),
    ],
}

const REFUSED: ScenarioAt<MisaPlace> = {
    id: "misa-refused",
    vendor: "misa",
    title: refused.title,
    summary: refused.summary,
    customer: "p-binh",
    steps: [misaBreaksNext(refused.breaks), misaAppSends(MISA_SCENARIO_WORDS.sends), misaCallsBack(refused.callback)],
}

const DECLINED: ScenarioAt<MisaPlace> = {
    id: "misa-declined",
    vendor: "misa",
    title: declined.title,
    summary: declined.summary,
    customer: "p-chi",
    steps: [
        misaAppSends(MISA_SCENARIO_WORDS.sends),
        misaCallsBack(booked.callback),
        { wait: 3000 },
        misaRefuses(declined.refuses, declined.reason),
    ],
}

/** The stories at MISA AMIS. */
export const MISA_SCENARIOS: ScenarioBook = {
    vendor: "misa",
    scenarios: [BOOKED, REFUSED, DECLINED],
}
