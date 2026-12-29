import type { SimulationContext, SimulationProfile } from "@modules/platform/simulation-vendor"
import type { GoogleHeldLocation, GoogleLocation, GoogleReview, GoogleState } from "./google.contracts"
import { businessAccountOf } from "./google-business.policy"

const ID_HEX = 32
const STAR_WORDS = ["ONE", "TWO", "THREE", "FOUR", "FIVE"] as const

/** The full name of a location in the reviews API, with the account that holds it. */
export const locationPath = (location: GoogleHeldLocation): string =>
    `accounts/${businessAccountOf(location.profileId)}/locations/${location.id}`

/**
 * A review as the API shows it. As in every Google answer a field that is empty or false is left out, so a review of stars
 * only has no `comment` and one with a name has no `isAnonymous`. `withReplyState` is off for `get`, which does not say it.
 */
export const reviewResource = (
    location: GoogleHeldLocation,
    review: GoogleReview,
    withReplyState: boolean,
): Record<string, unknown> => ({
    name: `${locationPath(location)}/reviews/${review.id}`,
    reviewId: review.id,
    reviewer: review.isAnonymous ? { isAnonymous: true } : { displayName: review.displayName },
    starRating: STAR_WORDS[review.stars - 1],
    ...(review.comment === "" ? {} : { comment: review.comment }),
    createTime: review.created,
    updateTime: review.updated,
    ...(review.reply === null
        ? {}
        : {
              reviewReply: {
                  comment: review.reply.comment,
                  updateTime: review.reply.updated,
                  // guess: how long Google looks at an answer is not published, so here it is approved at once
                  ...(withReplyState ? { reviewReplyState: "APPROVED" } : {}),
              },
          }),
})

/** The time of a change by a customer: it rises within a location, so newest first has no ties. */
const nextTime = (context: SimulationContext<GoogleState>, location: GoogleLocation): string => {
    const latest = Math.max(0, ...location.reviews.map((review) => Date.parse(review.updated)))
    return new Date(Math.max(context.now().getTime(), latest + 1)).toISOString()
}

/** What a customer says of a location. */
export interface GoogleReviewWords {
    /** 1 to 5. */
    readonly stars: number
    /** Empty for stars only. */
    readonly comment: string
}

/** Leaves the review of a customer, or replaces the one they have there: its id, first time and answer stay. */
export const leaveReview = (
    context: SimulationContext<GoogleState>,
    location: GoogleLocation,
    profile: SimulationProfile,
    { stars, comment }: GoogleReviewWords,
): GoogleReview => {
    const current = location.reviews.find((review) => review.profileId === profile.id)
    // the same stars and words again are no change
    if (current?.stars === stars && current.comment === comment) return current
    const updated = nextTime(context, location)
    if (current) return Object.assign(current, { stars, comment, updated })
    const review: GoogleReview = {
        id: `sim_${context.randomHex(ID_HEX)}`,
        profileId: profile.id,
        displayName: profile.name,
        isAnonymous: false,
        stars,
        comment,
        created: updated,
        updated,
        reply: null,
    }
    location.reviews.push(review)
    return review
}
