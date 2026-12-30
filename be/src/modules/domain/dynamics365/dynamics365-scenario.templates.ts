import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { DynamicsPlace } from "./dynamics365-scenario.contracts"
import { DYNAMICS_SCENARIO_WORDS } from "./messages/dynamics365-scenario.messages"
import {
    dynamicsAppMarks,
    dynamicsAppReads,
    dynamicsAppUpdates,
    dynamicsAsks,
    dynamicsCloses,
    dynamicsContacts,
    dynamicsProposes,
    dynamicsQualifies,
    dynamicsRenumbers,
    dynamicsTakes,
} from "./dynamics365-scenario.policy"

const { won, lost, contact } = DYNAMICS_SCENARIO_WORDS

const OFFER = 70_000_000

const WON: ScenarioAt<DynamicsPlace> = {
    id: "dynamics365-won",
    vendor: "dynamics365",
    title: won.title,
    summary: won.summary,
    customer: "p-an",
    steps: [
        dynamicsAsks(DYNAMICS_SCENARIO_WORDS.asks, won.subject, won.company),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        dynamicsAppMarks(won.marks, won.subject),
        { wait: 2500 },
        dynamicsQualifies(DYNAMICS_SCENARIO_WORDS.qualifies, won.subject),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        { wait: 2500 },
        dynamicsProposes(won.proposes, won.subject, OFFER),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        { wait: 3000 },
        dynamicsCloses(won.wins, won.subject, "won"),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
    ],
}

const LOST: ScenarioAt<DynamicsPlace> = {
    id: "dynamics365-lost",
    vendor: "dynamics365",
    title: lost.title,
    summary: lost.summary,
    customer: "p-binh",
    steps: [
        dynamicsAsks(DYNAMICS_SCENARIO_WORDS.asks, lost.subject, lost.company),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        { wait: 2500 },
        dynamicsContacts(lost.calls, lost.subject),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        { wait: 2500 },
        dynamicsQualifies(DYNAMICS_SCENARIO_WORDS.qualifies, lost.subject),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        { wait: 3000 },
        dynamicsCloses(lost.loses, lost.subject, "out-sold"),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
    ],
}

const CONTACT: ScenarioAt<DynamicsPlace> = {
    id: "dynamics365-contact",
    vendor: "dynamics365",
    title: contact.title,
    summary: contact.summary,
    customer: "p-chi",
    steps: [
        dynamicsRenumbers(contact.renumbers, contact.phone),
        dynamicsTakes(DYNAMICS_SCENARIO_WORDS.takes),
        dynamicsAppUpdates(contact.updates),
        dynamicsAppReads(contact.reads),
    ],
}

/** The stories at Dynamics 365. */
export const DYNAMICS365_SCENARIOS: ScenarioBook = {
    vendor: "dynamics365",
    scenarios: [WON, LOST, CONTACT],
}
