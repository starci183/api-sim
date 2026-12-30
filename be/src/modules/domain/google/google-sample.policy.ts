import { GoogleErrorCode } from "./errors/google.error"
import type { SimulationActionResult, SimulationContext } from "@modules/platform/simulation-vendor"
import { heldLocation } from "./google-business.policy"
import { googleInput, googleRefused } from "./google-input.policy"
import { reviewResource } from "./google-review.policy"
import { googleSampleSchema } from "./google-review.schema"
import type { GoogleState } from "./google.contracts"
import { GOOGLE_SCOPES } from "./google.templates"

/** Whether a person let an app at the reviews; an app that reads them needs no webhook address. */
export const hasReviewsApp = ({ grants }: GoogleState): boolean =>
    grants.some(({ revoked, scopes }) => !revoked && scopes.some((scope) => GOOGLE_SCOPES.reviews.includes(scope)))

/**
 * The simulator replies to a review in the place of an app that is not there. It is refused once a person let an app at the
 * reviews: a sample must never pass for the app's own reply.
 */
export const googleSampleAnswer = (input: unknown, context: SimulationContext<GoogleState>): SimulationActionResult => {
    const shape = '{"locationId": text, "profileId": text, "text": text}'
    const { locationId, profileId, text } = googleInput(input, googleSampleSchema, shape)
    if (hasReviewsApp(context.state))
        throw googleRefused("An app is connected here; it answers by itself.", GoogleErrorCode.AppConnected)
    const location = context.state.locations.find(({ id }) => id === locationId)
    const review = location?.reviews.find((candidate) => candidate.profileId === profileId)
    if (!location || !review)
        throw googleRefused("This person has no review of this location.", GoogleErrorCode.ReviewMissing)
    review.reply = { comment: text, updated: context.now().toISOString() }
    return { deliveryIds: [], result: reviewResource(heldLocation(location, ""), review, true) }
}
