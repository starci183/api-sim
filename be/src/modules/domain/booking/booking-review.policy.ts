import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingReview } from "./booking.contracts"
import { bookingData, bookingFailure } from "./booking-answer.policy"
import { bookingRoute } from "./booking-auth.policy"
import { bookingJson } from "./booking-body.policy"
import { bookingStamp } from "./booking-date.policy"

const BASE = "/review-api/properties/:property"
const DEFAULT_LIMIT = 10
const REPLY_MAX = 4000
const BODY_MAX = 65_536
const PARTS = ["clean", "facilities", "location", "services", "staff"] as const

type Context = SimulationContext<BookingStore>

/** One review as the calls answer it; the reply shows once Booking.com approved it. */
export const reviewOf = (state: BookingStore, review: BookingReview): Readonly<Record<string, unknown>> => {
    const reservation = state.reservations.find(({ id }) => id === review.reservationId)
    const { content, score, reply } = review
    const parts = Object.fromEntries(PARTS.map((part) => [part, content === null ? null : score]))
    return {
        review_id: review.id,
        reservation_id: Number(review.reservationId),
        created_timestamp: bookingStamp(review.createdAt),
        last_change_timestamp: bookingStamp(review.changedAt),
        content:
            content === null
                ? null
                : {
                      language_code: content.language,
                      headline: content.headline,
                      positive: content.positive,
                      negative: content.negative,
                  },
        scoring: { review_score: score, ...parts, value: null },
        reviewer:
            content === null || !reservation
                ? null
                : {
                      country_code: reservation.guest.countryCode.toLowerCase(),
                      name: reservation.guest.givenName,
                      is_genius: false,
                  },
        ...(reply?.isApproved ? { reply: { text: reply.text, last_change_timestamp: bookingStamp(reply.at) } } : {}),
    }
}

const numberOf = (value: string | null, fallback: number): number => {
    const number = Number(value ?? "")
    return Number.isSafeInteger(number) && number > 0 ? number : fallback
}

const list = ({ query, params }: SimulationRequest, context: Context): SimulationResponse => {
    const since = query.get("from_date") ?? ""
    const all = context.state.reviews.filter((review) => review.createdAt.slice(0, since.length) >= since)
    const start = numberOf(query.get("cursor"), 0)
    const page = all.slice(start, start + numberOf(query.get("limit"), DEFAULT_LIMIT))
    const next = new URL(`/review-api/properties/${params.property ?? ""}/reviews`, context.origin)
    if (since !== "") next.searchParams.set("from_date", since)
    next.searchParams.set("cursor", String(start + page.length))
    const reviews = page.map((review) => reviewOf(context.state, review))
    return bookingData(context.now(), { reviews }, { next_page: next.toString() })
}

const reviewIn = ({ params }: SimulationRequest, { state }: Context): BookingReview | undefined =>
    state.reviews.find(({ id }) => id === params.review)

const one = (request: SimulationRequest, context: Context): SimulationResponse => {
    const review = reviewIn(request, context)
    if (!review) return bookingFailure(404, "Review not found", context.now())
    return bookingData(context.now(), reviewOf(context.state, review))
}

const replyOf = (rawBody: Buffer): string => {
    const body = bookingJson(rawBody, BODY_MAX)
    const reply = isRecord(body) ? body.reply : undefined
    return typeof reply === "string" && reply.length <= REPLY_MAX ? reply.trim() : ""
}

const reply = (request: SimulationRequest, context: Context): SimulationResponse => {
    const at = context.now()
    const review = reviewIn(request, context)
    if (!review) return bookingFailure(404, "Review not found", at)
    // guess: the answer to a reply on a review without text is not documented
    if (review.content === null) return bookingFailure(400, "A review with scores only cannot be answered", at)
    const text = replyOf(request.rawBody)
    if (text === "") return bookingFailure(400, "reply is required", at)
    review.reply = { text, at: at.toISOString(), isApproved: false }
    return bookingData(at)
}

const averaged = (of: ReadonlyArray<BookingReview>) => {
    const sum = of.reduce((total, one) => total + one.score, 0)
    return { score: of.length === 0 ? null : Math.round((sum / of.length) * 10) / 10, review_count: of.length }
}

const score = (_: SimulationRequest, context: Context): SimulationResponse => {
    const { reviews } = context.state
    const written = reviews.filter(({ content }) => content !== null)
    const parts = Object.fromEntries(PARTS.map((part) => [part, averaged(written)]))
    return bookingData(context.now(), { scores: { review_score: averaged(reviews), ...parts } })
}

/** The guest reviews of a property, their replies and the scores. */
export const BOOKING_REVIEW_ROUTES: ReadonlyArray<SimulationRoute<BookingStore>> = [
    bookingRoute("GET", `${BASE}/reviews`, list),
    bookingRoute("GET", `${BASE}/reviews/:review`, one),
    bookingRoute("POST", `${BASE}/reviews/:review`, reply),
    bookingRoute("GET", `${BASE}/score`, score),
]
