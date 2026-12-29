import type { ScenarioAt, ScenarioBook, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { SapoPlace } from "./sapo-scenario.contracts"
import { SAPO_SCENARIO_WORDS as words } from "./messages/sapo-scenario.messages"
import {
    sapoCounterSale,
    isHooked,
    sapoHeard,
    sapoOutOfStock,
    sapoPaid,
    sapoRefunded,
    sapoSellsOut,
    sapoWebOrder,
} from "./sapo-scenario.policy"

/** A story: what is done, each deed heard by the app, with a pause between two. */
const story = (
    name: keyof typeof words.titles,
    customer: string,
    deeds: ReadonlyArray<ScenarioStepAt<SapoPlace>>,
): ScenarioAt<SapoPlace> => {
    const title: ScenarioWords = words.titles[name]
    const steps = deeds.flatMap((deed, index) => [...(index ? [{ wait: 2500 }] : []), deed, sapoHeard(words.heard)])
    return { id: `sapo-${name}`, vendor: "sapo", title, summary: words.summaries[name], customer, steps }
}

/** The stories at Sapo. A shop with no webhook of an app's own has no app connected. */
export const SAPO_SCENARIOS: ScenarioBook = {
    vendor: "sapo",
    scenarios: [
        story("order", "p-an", [sapoWebOrder(words.web), sapoPaid(words.paid)]),
        story("refund", "p-binh", [sapoCounterSale(words.sells), sapoRefunded(words.refunds)]),
        story("outOfStock", "p-chi", [sapoWebOrder(words.web), sapoOutOfStock(words.cancels)]),
        story("soldOut", "p-dung", [sapoSellsOut(words.buysAll)]),
    ],
    isConnected: ({ state }) => isHooked(state),
}
