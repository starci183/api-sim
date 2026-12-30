import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { ExpediaReview, ExpediaReviewResponse, ExpediaState } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import type { ExpediaReviewBody } from "./expedia.schema"
import { expediaRefused } from "./expedia-input.policy"
import { reservationOf } from "./expedia-reservation.policy"
import { EXPEDIA_EVENTS, notify } from "./expedia-webhook.policy"

/** A review with the notification it was announced with. */
export interface ExpediaReviewed {
    /** The review. */
    readonly review: ExpediaReview
    /** The queued notification, or null. */
    readonly deliveryId: SimulationDeliveryId
}

/** The review of this id, refused when there is none. */
export const reviewOf = (context: SimulationContext<ExpediaState>, id: string): ExpediaReview => {
    const found = context.state.reviews.find((candidate) => candidate.id === id)
    if (!found) throw expediaRefused(`There is no review ${id}.`, ExpediaErrorCode.Missing)
    return found
}

/** True while the property may still answer: an approved review without a pending or approved answer. */
export const canRespond = (review: ExpediaReview): boolean =>
    review.status === "APPROVED" && (review.response === null || review.response.status === "REJECTED")

const payloadOf = (context: SimulationContext<ExpediaState>, review: ExpediaReview): Record<string, unknown> => {
    const reservation = context.state.reservations.find(({ id }) => id === review.reservationId)
    return {
        property_id: context.state.propertyId,
        review_id: review.id,
        eg_reservation_id: review.reservationId,
        supplier_reservation_id: reservation?.confirmationCode ?? review.reservationId,
    }
}

/** A traveler submits a review; it waits for Expedia's approval. */
export const submitReview = (context: SimulationContext<ExpediaState>, draft: ExpediaReviewBody): ExpediaReviewed => {
    const reservation = reservationOf(context, draft.reservationId)
    if (reservation.checkOutDate > context.now().toISOString().slice(0, 10))
        throw expediaRefused("The stay is not over yet.", ExpediaErrorCode.NotAllowed)
    if (context.state.reviews.some((held) => held.reservationId === reservation.id))
        throw expediaRefused("This stay is already reviewed.", ExpediaErrorCode.NotAllowed)
    const at = context.now().toISOString()
    const review: ExpediaReview = {
        id: context.randomHex(24),
        reservationId: reservation.id,
        createdAt: at,
        updatedAt: at,
        status: "PENDING",
        title: draft.title,
        body: draft.text,
        rating: draft.rating,
        response: null,
    }
    context.state.reviews = [review, ...context.state.reviews]
    const { review_id: _unused, ...payload } = payloadOf(context, review)
    return { review, deliveryId: notify(context, EXPEDIA_EVENTS.reviewSubmitted, payload) }
}

/** Expedia approves a review, which the API returns from then on. */
export const approveReview = (context: SimulationContext<ExpediaState>, id: string): ExpediaReviewed => {
    const review = reviewOf(context, id)
    if (review.status === "APPROVED")
        throw expediaRefused("This review is already approved.", ExpediaErrorCode.NotAllowed)
    review.status = "APPROVED"
    review.updatedAt = context.now().toISOString()
    return { review, deliveryId: notify(context, EXPEDIA_EVENTS.reviewApproved, payloadOf(context, review)) }
}

/** The property answers an approved review; the answer waits for moderation. */
export const respondToReview = (
    context: SimulationContext<ExpediaState>,
    id: string,
    answer: Pick<ExpediaReviewResponse, "body" | "locale">,
): ExpediaReview => {
    const review = reviewOf(context, id)
    if (!canRespond(review))
        throw expediaRefused("This review is not eligible for a response.", ExpediaErrorCode.NotAllowed)
    const at = context.now().toISOString()
    review.response = { ...answer, status: "SUBMITTED", createdAt: at, updatedAt: at }
    review.updatedAt = at
    return review
}

/** Expedia approves or rejects the property's answer and says so. */
export const moderateResponse = (
    context: SimulationContext<ExpediaState>,
    id: string,
    isApproved: boolean,
): ExpediaReviewed => {
    const review = reviewOf(context, id)
    if (review.response?.status !== "SUBMITTED")
        throw expediaRefused("There is no answer waiting for moderation.", ExpediaErrorCode.NotAllowed)
    review.response.status = isApproved ? "APPROVED" : "REJECTED"
    review.response.updatedAt = context.now().toISOString()
    const eventType = isApproved ? EXPEDIA_EVENTS.responseApproved : EXPEDIA_EVENTS.responseRejected
    const deliveryId = notify(context, eventType, { property_id: context.state.propertyId, review_id: review.id })
    return { review, deliveryId }
}
