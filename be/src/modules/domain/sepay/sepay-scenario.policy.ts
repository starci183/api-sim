import type { ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { SepayPlace } from "./sepay-scenario.contracts"

type Step = ScenarioStepAt<SepayPlace>

// SePay itself gives an app thirty seconds
const APP_TAKES_MS = 32_000

/** The customer transfers this much with this text, to the first account of the shop. */
export const sepayPays = (title: ScenarioWords, amount: number, content: string): Step => ({
    do: "transfers",
    title,
    payment: () => ({ amount, content }),
    input: () => ({ amount, content }),
})

/** The app takes the webhook of the last transfer. */
export const sepayTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})
