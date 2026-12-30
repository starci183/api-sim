import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type {
    ExpediaMoments,
    ExpediaNode,
    ExpediaResponseArgs,
    ExpediaReviewFilter,
    ExpediaReviewOrder,
    ExpediaReviewPage,
    ExpediaRoots,
    ExpediaScoreArgs,
} from "./expedia-api.contracts"
import type { ExpediaReview, ExpediaState } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import { expediaRefused } from "./expedia-input.policy"
import { cursorOf, positionOf } from "./expedia-query.policy"
import { canRespond, respondToReview } from "./expedia-review.policy"

type Context = SimulationContext<ExpediaState>

/** The arguments of `reviews`. */
export interface ExpediaReviewsArgs {
    /** Records per page. */
    readonly pageSize: number
    /** The cursor of the page. */
    readonly after?: string | null
    /** What to keep. */
    readonly filter?: ExpediaReviewFilter | null
    /** Which way round. */
    readonly orderBy?: ExpediaReviewOrder | null
}

const isIn = (at: string, days: ExpediaMoments | null | undefined): boolean => {
    const day = at.slice(0, 10)
    return !days || (day >= days.from && day <= days.to)
}

const matches = (review: ExpediaReview, filter: ExpediaReviewFilter): boolean => {
    const ids = filter.reservation?.reservationIds
    if (filter.brandNames && !filter.brandNames.includes("EXPEDIA")) return false
    if (filter.reviewId && review.id !== filter.reviewId) return false
    if (filter.source && filter.source !== "PLATFORM") return false
    if (ids && !ids.some(({ id }) => id === review.reservationId)) return false
    const hasResponse = review.response !== null
    if (filter.hasOwnerResponse !== null && filter.hasOwnerResponse !== undefined)
        if (hasResponse !== filter.hasOwnerResponse) return false
    return isIn(review.createdAt, filter.createdDate) && isIn(review.updatedAt, filter.updatedDate)
}

const reviewView = (context: Context, review: ExpediaReview): ExpediaNode => {
    const reservation = context.state.reservations.find(({ id }) => id === review.reservationId)
    const { response } = review
    return {
        id: review.id,
        brandNameV2: "EXPEDIA",
        source: "PLATFORM",
        status: review.status,
        createdDateTime: review.createdAt,
        lastUpdatedDateTime: review.updatedAt,
        title: { locale: "vi-VN", value: review.title },
        body: { locale: "vi-VN", value: review.body },
        starRatings: [{ category: "overall", value: String(review.rating) }],
        isEligibleForResponse: canRespond(review),
        propertyId: [{ id: context.state.propertyId, idSource: "EXPEDIA" }],
        reservation: reservation && {
            checkInDate: reservation.checkInDate,
            checkOutDate: reservation.checkOutDate,
            status: "STAYED",
            primaryGuest: { firstName: reservation.firstName, lastName: reservation.lastName },
            reservationIds: [{ id: reservation.id, idSource: "EXPEDIA" }],
        },
        response: response && {
            body: { locale: response.locale, value: response.body },
            createdDateTime: response.createdAt,
            lastUpdatedDateTime: response.updatedAt,
            status: response.status,
        },
    }
}

/** `reviews` of a property: approved reviews only, a page at a time; the cursor is null on the last page. */
export const propertyReviews = (context: Context, args: ExpediaReviewsArgs): ExpediaReviewPage => {
    if (args.pageSize < 1) throw expediaRefused("pageSize must be at least 1.")
    const by = args.orderBy?.lastUpdatedDateTime ? "updatedAt" : "createdAt"
    const order = args.orderBy?.lastUpdatedDateTime ?? args.orderBy?.createdDateTime ?? "DESC"
    const sign = order === "DESC" ? -1 : 1
    const found = context.state.reviews
        .filter((review) => review.status === "APPROVED" && matches(review, args.filter ?? {}))
        .toSorted((left, right) => sign * left[by].localeCompare(right[by]))
    const start = positionOf(args.after)
    const page = found.slice(start, start + args.pageSize)
    const next = start + page.length
    return {
        totalCount: found.length,
        cursor: next < found.length ? cursorOf(next) : null,
        reviews: page.map((review) => reviewView(context, review)),
    }
}

/** `aggregatedReviews` of a property: the averages of the approved reviews, only the Expedia brand holding any. */
export const propertyScores = (context: Context, args: ExpediaScoreArgs): ExpediaNode => {
    const approved = context.state.reviews.filter((review) => review.status === "APPROVED")
    const total = approved.reduce((sum, review) => sum + review.rating, 0)
    return {
        brandsWithScores: args.filters.brandNames.map((brandName) => {
            const count = brandName === "EXPEDIA" ? approved.length : 0
            const score = count === 0 ? 0 : total / count
            return {
                brandName,
                totalReviewsCount: count,
                categoriesWithScore:
                    count === 0 ? [] : [{ category: "overall", value: { reviewsCount: count, score } }],
            }
        }),
    }
}

/** The review mutation at the root. */
export const feedbackRoots = (context: Context): ExpediaRoots => ({
    setReviewResponse: (args: ExpediaResponseArgs) => {
        if (args.propertyId !== context.state.propertyId)
            throw expediaRefused("Supplier not found or not fully onboarded.", ExpediaErrorCode.Missing)
        const review = respondToReview(context, args.reviewId, { body: args.body.value, locale: args.body.locale })
        const response = review.response
        return (
            response && {
                body: { locale: response.locale, value: response.body },
                createdDateTime: response.createdAt,
                status: response.status,
            }
        )
    },
})
