import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { ZaloPlace } from "./zalo-scenario.contracts"

type Moment = ScenarioMoment<ZaloPlace["state"]>

type Step = ScenarioStepAt<ZaloPlace>

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The customer writes these words. */
export const zaloSays = (title: ScenarioWords, text: string): Step => ({
    do: "messages",
    title,
    input: ({ customer }) => ({ profileId: customer, text }),
})

/** The customer sends a picture. */
export const zaloSendsPicture = (title: ScenarioWords): Step => ({
    do: "messages",
    title,
    input: ({ customer }) => ({ profileId: customer, kind: "image" }),
})

/** The customer follows the account, or stops following it. */
export const zaloFollows = (title: ScenarioWords, following: boolean): Step => ({
    do: "follow",
    title,
    input: ({ customer }) => ({ profileId: customer, following }),
})

/** The app takes the webhooks of what the customer did last. */
export const zaloTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** Whether the account has written to the customer since something was last done. */
export const zaloHasReplied = ({ state, customer, since }: Moment): boolean =>
    state.conversations
        .filter(({ profileId }) => profileId === customer)
        .some(({ messages }) => messages.some((message) => message.from === "oa" && message.at >= since))

/** The app writes to the customer; without an app these words are shown as a sample. */
export const zaloReplies = (title: ScenarioWords, sample: string): Step => ({
    expect: "call",
    what: zaloHasReplied,
    withinMs: APP_WRITES_MS,
    title,
    sample: { do: "sample-answer", input: ({ customer }) => ({ profileId: customer, text: sample }) },
})
