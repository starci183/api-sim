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

/** The state with the times, in simulated ms, of the latest API v2 calls. */
type RereadState = SepayPlace["state"] & { readonly recentV2Calls?: ReadonlyArray<number> }

/** The app reads from API v2, which the story of a missed notice waits for. */
export const sepayRereads = (title: ScenarioWords, withinMs: number): Step => ({
    expect: "call",
    withinMs,
    title,
    what: ({ state, since }) => {
        const { recentV2Calls = [] }: RereadState = state
        return recentV2Calls.some((at) => at >= Date.parse(since))
    },
})
