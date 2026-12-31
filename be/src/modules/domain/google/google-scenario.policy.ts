import {
    spoken,
    type ScenarioConnection,
    type ScenarioMoment,
    type ScenarioStepAt,
    type ScenarioWords,
    type ScenarioSpeech,
} from "@modules/domain/scenarios"
import { hasReviewsApp } from "./google-sample.policy"
import type { GooglePlace } from "./google-scenario.contracts"
import type { GoogleReview, GoogleState } from "./google.contracts"

type Moment = ScenarioMoment<GoogleState>

type Step = ScenarioStepAt<GooglePlace>

// an app reads the reviews on a schedule of its own, no webhook wakes it
const APP_READS_MS = 120_000

/** The review of the customer at the first location of the shop. */
const reviewOf = ({ state, customer }: Moment): GoogleReview | undefined =>
    state.locations[0]?.reviews.find(({ profileId }) => profileId === customer)

/** The customer leaves this review. One they left when the story played before goes first: the app sees a new one each time. */
export const googleReviews = (title: ScenarioWords, stars: number, comment: ScenarioSpeech): Step => ({
    do: "reviews",
    title,
    input: ({ state, customer, trade }) => {
        const [location] = state.locations
        const said = spoken(comment, trade)
        return location ? { locationId: location.id, profileId: customer, stars, comment: said, isNew: true } : null
    },
})

/** The customer turns the review they left into this one. */
export const googleReviewChanges = (title: ScenarioWords, stars: number, comment: ScenarioSpeech): Step => ({
    do: "reviews",
    title,
    input: ({ state, customer, trade }) => {
        const [location] = state.locations
        const said = spoken(comment, trade)
        return location ? { locationId: location.id, profileId: customer, stars, comment: said } : null
    },
})

/** The app replies to the review; without an app these words are shown as a sample. */
export const googleReplies = (title: ScenarioWords, sample: ScenarioSpeech): Step => ({
    expect: "call",
    what: (moment) => (reviewOf(moment)?.reply?.updated ?? "") >= moment.since,
    withinMs: APP_READS_MS,
    title,
    sample: {
        do: "sample-answer",
        input: ({ state, customer, trade }) => {
            const [location] = state.locations
            return location ? { locationId: location.id, profileId: customer, text: spoken(sample, trade) } : null
        },
    },
})

/** An app that only reads needs no webhook address; a consent tells that one is there. */
export const isGoogleConnected = ({ state }: ScenarioConnection<GoogleState>): boolean => hasReviewsApp(state)
