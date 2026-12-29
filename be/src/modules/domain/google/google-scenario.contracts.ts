import type { GoogleState } from "./google.contracts"
import type { GoogleReviewActionBody, GoogleSampleBody } from "./google-review.schema"

/** The actions a story uses, each with its input. */
export interface GoogleScenarioActions {
    /** A customer leaves a review, or changes the one they have. */
    readonly reviews: GoogleReviewActionBody
    /** The simulator answers in the place of an app. */
    readonly "sample-answer": GoogleSampleBody
}

/** Google as a story may touch it. */
export interface GooglePlace {
    /** The vendor id. */
    readonly id: "google"
    /** The locations of the shop with their reviews. */
    readonly state: GoogleState
    /** What can be done. */
    readonly actions: GoogleScenarioActions
}
