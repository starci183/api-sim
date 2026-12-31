import { perTrade, type ScenarioAt, type ScenarioBook } from "@modules/domain/scenarios"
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
    steps: [
        googleReviews(praise.writes, 5, perTrade(praise.words.goods, praise.words.hotel, praise.words.dealer)),
        googleReplies(
            GOOGLE_SCENARIO_WORDS.reads,
            perTrade(praise.thanks.goods, praise.thanks.hotel, praise.thanks.dealer),
        ),
    ],
}

const COMPLAINT: ScenarioAt<GooglePlace> = {
    id: "google-complaint",
    vendor: "google",
    title: complaint.title,
    summary: complaint.summary,
    customer: "p-dung",
    steps: [
        googleReviews(
            complaint.writes,
            1,
            perTrade(complaint.words.goods, complaint.words.hotel, complaint.words.dealer),
        ),
        googleReplies(
            GOOGLE_SCENARIO_WORDS.reads,
            perTrade(complaint.sorry.goods, complaint.sorry.hotel, complaint.sorry.dealer),
        ),
        { wait: 4000 },
        googleReviewChanges(
            complaint.edits,
            4,
            perTrade(complaint.better.goods, complaint.better.hotel, complaint.better.dealer),
        ),
    ],
}

const STARS: ScenarioAt<GooglePlace> = {
    id: "google-stars",
    vendor: "google",
    title: stars.title,
    summary: stars.summary,
    customer: "p-em",
    steps: [
        googleReviews(stars.gives, 3, ""),
        googleReplies(GOOGLE_SCENARIO_WORDS.reads, perTrade(stars.asks.goods, stars.asks.hotel, stars.asks.dealer)),
    ],
}

/** The stories at Google. */
export const GOOGLE_SCENARIOS: ScenarioBook<GoogleState> = {
    vendor: "google",
    scenarios: [PRAISE, COMPLAINT, STARS],
    isConnected: isGoogleConnected,
}
