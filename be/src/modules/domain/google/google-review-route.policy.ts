import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleHeldLocation, GoogleReview, GoogleState } from "./google.contracts"
import { googleOk } from "./google-answer.policy"
import { jsonBody } from "./google-body.policy"
import {
    accountOf,
    businessForbidden,
    businessInvalid,
    businessNotFound,
    businessRoute,
    locationsOf,
} from "./google-business.policy"
import { reviewPage } from "./google-review-page.policy"
import { locationPath, reviewResource } from "./google-review.policy"
import { googleReplySchema, googleReviewBatchSchema } from "./google-review.schema"
import type { GoogleWork } from "./google-route.policy"
import { GOOGLE_SCOPES } from "./google.templates"

const LOCATION = "/v4/accounts/:accountId/locations/:locationId"
const REVIEW = `${LOCATION}/reviews/:reviewId`

const route = (
    method: SimulationRoute<GoogleState>["method"],
    pattern: string,
    work: GoogleWork,
): SimulationRoute<GoogleState> => businessRoute({ method, pattern, scopes: GOOGLE_SCOPES.reviews }, work)

/** The work of a call on one location of the caller. */
type LocationWork = (request: SimulationRequest, location: GoogleHeldLocation) => SimulationResponse

const onLocation =
    (work: LocationWork): GoogleWork =>
    (request, context, caller) => {
        const { accountId, locationId } = request.params
        const location = locationsOf(context, caller).find((candidate) => candidate.id === locationId)
        return location && accountId === accountOf(caller) ? work(request, location) : businessForbidden()
    }

/** The work of a call on one review of the caller's location. */
type ReviewWork = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
    review: GoogleReview,
    location: GoogleHeldLocation,
) => SimulationResponse

const onReview =
    (work: ReviewWork): GoogleWork =>
    (request, context, caller) =>
        onLocation((_, location) => {
            const review = location.reviews.find((candidate) => candidate.id === request.params.reviewId)
            return review ? work(request, context, review, location) : businessNotFound()
        })(request, context, caller)

/** The mean of the stars; Google names no rounding, so there is none. */
const averageOf = (reviews: ReadonlyArray<GoogleReview>): number =>
    reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length

const list = onLocation(({ query }, location) => {
    const { reviews } = location
    const page = reviewPage(
        reviews.map((review) => ({ location, review })),
        [location.id],
        { pageSize: query.get("pageSize"), pageToken: query.get("pageToken"), orderBy: query.get("orderBy") },
    )
    if ("fault" in page) return businessInvalid(page.fault)
    const { entries, ...more } = page
    // Google leaves empty lists and zeros out of its answers
    if (reviews.length === 0) return googleOk({})
    return googleOk({
        ...(entries.length === 0
            ? {}
            : { reviews: entries.map(({ review }) => reviewResource(location, review, true)) }),
        averageRating: averageOf(reviews),
        totalReviewCount: reviews.length,
        ...more,
    })
})

const batch: GoogleWork = (request, context, caller) => {
    if (request.params.accountId !== accountOf(caller)) return businessForbidden()
    const body = jsonBody(request, googleReviewBatchSchema)
    if (!body) return businessInvalid("Invalid body: locationNames is required and takes at most 50 names.")
    const names = [...new Set(body.locationNames)]
    const locations = locationsOf(context, caller).filter((location) => names.includes(locationPath(location)))
    if (locations.length < names.length) return businessForbidden()
    const found = locations.flatMap((location) => location.reviews.map((review) => ({ location, review })))
    const page = reviewPage(
        body.ignoreRatingOnlyReviews ? found.filter(({ review }) => review.comment !== "") : found,
        names,
        {
            pageSize: body.pageSize === undefined ? null : String(body.pageSize),
            pageToken: body.pageToken ?? null,
            orderBy: body.orderBy ?? null,
        },
    )
    if ("fault" in page) return businessInvalid(page.fault)
    const { entries, ...more } = page
    if (entries.length === 0) return googleOk({})
    return googleOk({
        locationReviews: entries.map(({ location, review }) => ({
            name: locationPath(location),
            review: reviewResource(location, review, true),
        })),
        ...more,
    })
}

/** Answers a review or replaces the answer. The time of the review stays: Google keeps one time for each. */
const updateReply = onReview((request, context, review) => {
    const body = jsonBody(request, googleReplySchema)
    if (!body) return businessInvalid("Invalid reply: comment is required and takes at most 4096 bytes.")
    review.reply = { comment: body.comment, updated: context.now().toISOString() }
    return googleOk({ comment: review.reply.comment, updateTime: review.reply.updated })
})

const deleteReply = onReview((_request, _context, review) => {
    // guess: what Google says when there is no answer to delete is not published
    if (review.reply === null) return businessNotFound()
    review.reply = null
    return googleOk({})
})

/** The reviews part of `mybusiness.googleapis.com`, version 4.9. */
export const GOOGLE_REVIEW_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    route("GET", `${LOCATION}/reviews`, list),
    route("POST", "/v4/accounts/:accountId/locations:batchGetReviews", batch),
    route(
        "GET",
        REVIEW,
        onReview((_request, _context, review, location) => googleOk(reviewResource(location, review, false))),
    ),
    route("PUT", `${REVIEW}/reply`, updateReply),
    route("DELETE", `${REVIEW}/reply`, deleteReply),
]
