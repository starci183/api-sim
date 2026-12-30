import { GoogleErrorCode } from "./errors/google.error"
import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleLocation, GoogleState } from "./google.contracts"
import { heldLocation } from "./google-business.policy"
import { googleHeld, googleInput, googleRefused } from "./google-input.policy"
import { leaveReview, reviewResource } from "./google-review.policy"
import { googleSampleAnswer } from "./google-sample.policy"
import { googleReviewActionSchema, googleReviewDeleteSchema, googleSampleSchema } from "./google-review.schema"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const locationNamed = ({ state }: SimulationContext<GoogleState>, id: string): GoogleLocation =>
    googleHeld(state.locations, id, "There is no location with this id.", GoogleErrorCode.LocationMissing)

const reviews = (input: unknown, context: SimulationContext<GoogleState>) => {
    const shape = '{"locationId": text, "profileId": text, "stars": 1 to 5, "comment"?: text, "isNew"?: boolean}'
    const { locationId, profileId, stars, comment, isNew } = googleInput(input, googleReviewActionSchema, shape)
    const location = locationNamed(context, locationId)
    const profile = context.profiles.find((candidate) => candidate.id === profileId)
    if (!profile) throw googleRefused("There is no such profile.", GoogleErrorCode.ProfileMissing)
    if (isNew === true) location.reviews = location.reviews.filter((each) => each.profileId !== profile.id)
    const review = leaveReview(context, location, profile, { stars, comment: (comment ?? "").trim() })
    // Google names a review after the account that reads it; a location of the shop's app has the first that allowed it
    const held = heldLocation(location, context.state.grants[0]?.profileId ?? "")
    return { deliveryIds: [], result: reviewResource(held, review, true) }
}

const reviewsDelete = (input: unknown, context: SimulationContext<GoogleState>) => {
    const shape = '{"locationId": text, "profileId": text}'
    const { locationId, profileId } = googleInput(input, googleReviewDeleteSchema, shape)
    const location = locationNamed(context, locationId)
    const review = location.reviews.find((candidate) => candidate.profileId === profileId)
    if (!review) throw googleRefused("This person has no review of this location.", GoogleErrorCode.ReviewMissing)
    location.reviews = location.reviews.filter((candidate) => candidate !== review)
    return { deliveryIds: [], result: { reviewId: review.id } }
}

/** What a customer does with their review of a business; Google tells the app nothing, which reads the list again. */
export const GOOGLE_REVIEW_ACTIONS: ReadonlyArray<SimulationAction<GoogleState>> = [
    {
        name: "reviews",
        summary: "A customer reviews a business location, or changes the one review they have there.",
        input: googleReviewActionSchema,
        example: {
            locationId: "10000000000000000001",
            profileId: "p-dung",
            stars: 2,
            comment: GOOGLE_MESSAGES.vi["example.review"] ?? "",
        },
        run: reviews,
    },
    {
        name: "reviews-delete",
        summary: "A customer deletes their review of a business location.",
        input: googleReviewDeleteSchema,
        example: { locationId: "10000000000000000001", profileId: "p-binh" },
        run: reviewsDelete,
    },
    {
        name: "sample-answer",
        summary: "The simulator replies to a review in the place of an app; only while no app is connected.",
        input: googleSampleSchema,
        example: {
            locationId: "10000000000000000001",
            profileId: "p-binh",
            text: GOOGLE_MESSAGES.vi["example.sample"] ?? "",
        },
        run: googleSampleAnswer,
    },
]
