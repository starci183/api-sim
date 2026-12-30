import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { GooglePlace } from "./google-scenario.contracts"
import { googleReplies, googleReviewChanges, googleReviews, isGoogleConnected } from "./google-scenario.policy"
import type { GoogleState } from "./google.contracts"
import { GOOGLE_SCENARIO_WORDS } from "./messages/google-scenario.messages"

const { praise, complaint, stars } = GOOGLE_SCENARIO_WORDS

const PRAISE: ScenarioAt<GooglePlace> = {
    id: "google-praise",
    vendor: "google",
    title: praise.title,
    summary: praise.summary,
    customer: "p-em",
    steps: [googleReviews(praise.writes, 5, praise.words), googleReplies(GOOGLE_SCENARIO_WORDS.reads, praise.thanks)],
}

const COMPLAINT: ScenarioAt<GooglePlace> = {
    id: "google-complaint",
    vendor: "google",
    title: complaint.title,
    summary: complaint.summary,
    customer: "p-dung",
    steps: [
        googleReviews(complaint.writes, 1, complaint.words),
        googleReplies(GOOGLE_SCENARIO_WORDS.reads, complaint.sorry),
        { wait: 4000 },
        googleReviewChanges(complaint.edits, 4, complaint.better),
    ],
}

const STARS: ScenarioAt<GooglePlace> = {
    id: "google-stars",
    vendor: "google",
    title: stars.title,
    summary: stars.summary,
    customer: "p-em",
    steps: [googleReviews(stars.gives, 3, ""), googleReplies(GOOGLE_SCENARIO_WORDS.reads, stars.asks)],
}

/** The stories at Google. */
export const GOOGLE_SCENARIOS: ScenarioBook<GoogleState> = {
    vendor: "google",
    scenarios: [PRAISE, COMPLAINT, STARS],
    isConnected: isGoogleConnected,
}
