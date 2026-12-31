import {
    spoken,
    type ScenarioMoment,
    type ScenarioStepAt,
    type ScenarioWords,
    type ScenarioSpeech,
} from "@modules/domain/scenarios"
import type { ZaloPlace } from "./zalo-scenario.contracts"

type Moment = ScenarioMoment<ZaloPlace["state"]>

type Step = ScenarioStepAt<ZaloPlace>

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The customer writes these words. */
export const zaloSays = (title: ScenarioWords, text: ScenarioSpeech): Step => ({
    do: "messages",
    title,
    input: ({ customer, trade }) => ({ profileId: customer, text: spoken(text, trade) }),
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

/** What the account wrote to the customer since something was last done; null while it wrote nothing. */
const wroteSince = ({ state, customer, since }: Moment): string | null => {
    const message = state.conversations
        .filter(({ profileId }) => profileId === customer)
        .flatMap(({ messages }) => messages)
        .findLast(({ from, at }) => from === "oa" && at >= since)
    return message ? (message.text ?? "") : null
}

/** The app writes to the customer; without an app these words are shown as a sample. */
export const zaloReplies = (title: ScenarioWords, sample: ScenarioSpeech): Step => ({
    expect: "call",
    what: (moment) => wroteSince(moment) !== null,
    heard: (moment) => wroteSince(moment) ?? "",
    withinMs: APP_WRITES_MS,
    title,
    sample: {
        do: "sample-answer",
        input: ({ customer, trade }) => ({ profileId: customer, text: spoken(sample, trade) }),
    },
})
