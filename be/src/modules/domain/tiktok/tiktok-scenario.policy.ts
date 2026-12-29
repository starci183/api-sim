import type { ScenarioConnection, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import { isOpen } from "./tiktok-finish.policy"
import type { TiktokPlace } from "./tiktok-scenario.contracts"
import type { TiktokState } from "./tiktok.contracts"

type Step = ScenarioStepAt<TiktokPlace>

const APP_TAKES_MS = 10_000
// the viewer goes to their own app and publishes there
const VIEWER_PUBLISHES_MS = 120_000

/** The app publishes a video, with the whole file when it uploads one; without an app the simulator does it with this caption. */
export const tiktokPublishes = (title: ScenarioWords, caption: string): Step => ({
    expect: "call",
    what: ({ state, since }) =>
        state.publishes.some(({ at, uploadedBytes, videoBytes }) => at >= since && uploadedBytes >= videoBytes),
    withinMs: VIEWER_PUBLISHES_MS,
    title,
    sample: { do: "sample-publish", input: ({ customer }) => ({ profileId: customer, title: caption }) },
})

/** TikTok is done with the newest video that waits; `failReason` is one of its own words. */
export const tiktokFinishes = (title: ScenarioWords, failReason?: string): Step => ({
    do: "publish-finish",
    title,
    input: ({ state }) => {
        const publish = state.publishes.find((candidate) => isOpen(candidate))
        return publish ? { publishId: publish.id, failReason } : null
    },
})

/** The owner of a connected account removes the app; nothing happens while no account is connected. */
export const tiktokRevokes = (title: ScenarioWords): Step => ({
    do: "revoke",
    title,
    input: ({ state }) => {
        const grant = state.grants.at(-1)
        return grant ? { profileId: grant.profileId } : null
    },
})

/** The app takes the webhook of what happened last. */
export const tiktokTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** An app may ask for the status of a video instead of taking webhooks; a consent tells that one is there. */
export const isTiktokConnected = ({ state }: ScenarioConnection<TiktokState>): boolean => state.grants.length > 0
