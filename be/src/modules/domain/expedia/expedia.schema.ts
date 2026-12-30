import { z } from "zod"

const ID_MAX = 100
const TEXT_MAX = 2000
const TITLE_MAX = 120

const id = z.string().max(ID_MAX)
const reservationId = id.meta({ description: "A reservation of this property.", "x-sim-source": "reservations" })
const reviewId = id.meta({ description: "A review of this property.", "x-sim-source": "reviews" })
const day = z.iso.date().max(10)
const nights = z.number().int().min(1).max(30)
const adults = z.number().int().min(1).max(8)
const text = z.string().min(1).max(TEXT_MAX)

/** A schema that reads a `T`. */
export type ExpediaReader<T> = z.ZodType<T>

/** The read body of `book`. */
export interface ExpediaBookBody {
    /** Who books. */
    readonly profileId: string
    /** Arrival day. */
    readonly arrival?: string | undefined
    /** Nights. */
    readonly nights?: number | undefined
    /** Adults. */
    readonly adults?: number | undefined
    /** Who collects the money. */
    readonly businessModel?: "EXPEDIA_COLLECT" | "HOTEL_COLLECT" | undefined
}

/** The body of `book`. */
export const expediaBookSchema: ExpediaReader<ExpediaBookBody> = z.strictObject({
    profileId: id.meta({ description: "The traveler who books.", "x-sim-source": "profiles" }),
    arrival: day.optional().meta({ description: "Arrival day; a week from now when absent." }),
    nights: nights.optional().meta({ description: "Nights of the stay.", default: 1 }),
    adults: adults.optional().meta({ description: "Adults.", default: 2 }),
    businessModel: z
        .enum(["EXPEDIA_COLLECT", "HOTEL_COLLECT"])
        .optional()
        .meta({ description: "Who collects the money.", default: "EXPEDIA_COLLECT" }),
})

/** The read body of `modify`. */
export interface ExpediaModifyBody {
    /** The reservation. */
    readonly reservationId: string
    /** New arrival day. */
    readonly arrival?: string | undefined
    /** New number of nights. */
    readonly nights?: number | undefined
    /** New number of adults. */
    readonly adults?: number | undefined
}

/** The body of `modify`. */
export const expediaModifySchema: ExpediaReader<ExpediaModifyBody> = z.strictObject({
    reservationId,
    arrival: day.optional().meta({ description: "New arrival day; the present one when absent." }),
    nights: nights.optional().meta({ description: "New number of nights." }),
    adults: adults.optional().meta({ description: "New number of adults." }),
})

/** The read body of an action that names one reservation. */
export interface ExpediaReservationBody {
    /** The reservation. */
    readonly reservationId: string
}

/** The body of `cancel`, `confirm`, `check-in` and `request-waiver`. */
export const expediaReservationSchema: ExpediaReader<ExpediaReservationBody> = z.strictObject({ reservationId })

/** The read body of `message`. */
export interface ExpediaMessageBody {
    /** The reservation. */
    readonly reservationId: string
    /** The words. */
    readonly text: string
    /** Who writes. */
    readonly sender?: "traveler" | "property" | undefined
}

/** The body of `message`. */
export const expediaMessageSchema: ExpediaReader<ExpediaMessageBody> = z.strictObject({
    reservationId,
    text: text.meta({ description: "The words." }),
    sender: z.enum(["traveler", "property"]).optional().meta({ description: "Who writes.", default: "traveler" }),
})

/** The read body of `review`. */
export interface ExpediaReviewBody {
    /** The reservation. */
    readonly reservationId: string
    /** Stars. */
    readonly rating: number
    /** A short heading. */
    readonly title: string
    /** The words. */
    readonly text: string
}

/** The body of `review`. */
export const expediaReviewSchema: ExpediaReader<ExpediaReviewBody> = z.strictObject({
    reservationId,
    rating: z.number().int().min(1).max(5).meta({ description: "Stars, 1 to 5." }),
    title: z.string().min(1).max(TITLE_MAX).meta({ description: "A short heading." }),
    text: text.meta({ description: "The words." }),
})

/** The read body of `approve-review`. */
export interface ExpediaReviewIdBody {
    /** The review. */
    readonly reviewId: string
}

/** The body of `approve-review`. */
export const expediaReviewIdSchema: ExpediaReader<ExpediaReviewIdBody> = z.strictObject({ reviewId })

/** The read body of `respond`. */
export interface ExpediaRespondBody {
    /** The review. */
    readonly reviewId: string
    /** The words. */
    readonly text: string
}

/** The body of `respond`. */
export const expediaRespondSchema: ExpediaReader<ExpediaRespondBody> = z.strictObject({
    reviewId,
    text: text.meta({ description: "The words." }),
})

/** The read body of `moderate-response`. */
export interface ExpediaModerateBody {
    /** The review. */
    readonly reviewId: string
    /** What Expedia decides. */
    readonly decision: "approve" | "reject"
}

/** The body of `moderate-response`. */
export const expediaModerateSchema: ExpediaReader<ExpediaModerateBody> = z.strictObject({
    reviewId,
    decision: z.enum(["approve", "reject"]).meta({ description: "What Expedia decides about the answer." }),
})
