import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { SepayPlace } from "./sepay-scenario.contracts"
import { SEPAY_SCENARIO_WORDS } from "./messages/sepay-scenario.messages"
import { sepayPays, sepayRereads, sepayTakes } from "./sepay-scenario.policy"

const { paid, short, twice, noCode, resent, reread } = SEPAY_SCENARIO_WORDS

const APP_FAILS_MS = 32_000
// the whole schedule of SePay, 33 minutes, passes in 33 seconds
const RESENT_MS = 40_000
const PRICE = 350_000
const APP_READS_MS = 60_000

const PAID: ScenarioAt<SepayPlace> = {
    id: "sepay-paid",
    vendor: "sepay",
    title: paid.title,
    summary: paid.summary,
    customer: "p-an",
    steps: [sepayPays(paid.pays, PRICE, "DH1042"), sepayTakes(SEPAY_SCENARIO_WORDS.takes)],
}

const SHORT: ScenarioAt<SepayPlace> = {
    id: "sepay-short",
    vendor: "sepay",
    title: short.title,
    summary: short.summary,
    customer: "p-binh",
    steps: [
        sepayPays(short.paysLess, 300_000, "DH1043"),
        sepayTakes(SEPAY_SCENARIO_WORDS.takes),
        { wait: 4000 },
        sepayPays(short.paysRest, 50_000, "DH1043 chuyen them"),
        sepayTakes(SEPAY_SCENARIO_WORDS.takes),
    ],
}

const TWICE: ScenarioAt<SepayPlace> = {
    id: "sepay-twice",
    vendor: "sepay",
    title: twice.title,
    summary: twice.summary,
    customer: "p-chi",
    steps: [
        sepayPays(twice.pays, PRICE, "DH1044"),
        sepayTakes(SEPAY_SCENARIO_WORDS.takes),
        { wait: 3000 },
        sepayPays(twice.paysAgain, PRICE, "DH1044"),
        sepayTakes(SEPAY_SCENARIO_WORDS.takes),
    ],
}

const NO_CODE: ScenarioAt<SepayPlace> = {
    id: "sepay-no-code",
    vendor: "sepay",
    title: noCode.title,
    summary: noCode.summary,
    customer: "p-dung",
    steps: [sepayPays(noCode.pays, PRICE, "chuyen tien ao thun"), sepayTakes(SEPAY_SCENARIO_WORDS.takes)],
}

const REREAD: ScenarioAt<SepayPlace> = {
    id: "sepay-reread",
    vendor: "sepay",
    title: reread.title,
    summary: reread.summary,
    customer: "p-an",
    steps: [
        { wait: 5000, title: resent.break },
        sepayPays(reread.pays, PRICE, "DH1046"),
        { expect: "delivery", what: "failed", withinMs: APP_FAILS_MS, title: resent.fails },
        { wait: 3000, title: resent.mend },
        sepayRereads(reread.reads, APP_READS_MS),
    ],
}

const RESENT: ScenarioAt<SepayPlace> = {
    id: "sepay-resent",
    vendor: "sepay",
    title: resent.title,
    summary: resent.summary,
    customer: "p-em",
    conditions: { retrySpeed: "fast", values: { retryOnServerError: "true" } },
    steps: [
        {
            wait: 5000,
            title: resent.break,
        },
        sepayPays(resent.pays, PRICE, "DH1045"),
        {
            expect: "delivery",
            what: "failed",
            withinMs: APP_FAILS_MS,
            title: resent.fails,
        },
        { wait: 3000, title: resent.mend },
        {
            expect: "delivery",
            what: "resent",
            withinMs: RESENT_MS,
            title: resent.arrives,
        },
    ],
}

/** The stories at SePay. */
export const SEPAY_SCENARIOS: ScenarioBook = {
    vendor: "sepay",
    scenarios: [PAID, SHORT, TWICE, NO_CODE, RESENT, REREAD],
}
