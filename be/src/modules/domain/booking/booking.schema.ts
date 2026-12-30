import { z } from "zod"
import { BOOKING_TOPICS } from "./booking.contracts"

const ID_MAX = 80
const TEXT_MAX = 2000
const DAYS_MAX = 365
const NIGHTS_MAX = 30
const SCORE_MAX = 10

const id = z.string().max(ID_MAX)
const words = z.string().max(TEXT_MAX)

/** A schema that reads a `T`. */
export type BookingReader<T> = z.ZodType<T>

/** The read body of `book`. */
export interface BookingBookBody {
    /** Who books. */
    readonly profileId: string
    /** Days until arrival; 10 when absent. */
    readonly daysAhead?: number | undefined
    /** How many nights; 1 when absent. */
    readonly nights?: number | undefined
}

/** The body of `book`. */
export const bookingBookSchema: BookingReader<BookingBookBody> = z.strictObject({
    profileId: id.meta({ description: "The guest who books.", "x-sim-source": "profiles" }),
    daysAhead: z
        .number()
        .int()
        .min(0)
        .max(DAYS_MAX)
        .optional()
        .meta({ description: "Days until arrival.", default: 10 }),
    nights: z.number().int().min(1).max(NIGHTS_MAX).optional().meta({ description: "How many nights.", default: 1 }),
})

/** The read body of `change`. */
export interface BookingChangeBody {
    /** Which reservation. */
    readonly reservationId: string
    /** The new number of nights. */
    readonly nights: number
}

/** The body of `change`. */
export const bookingChangeSchema: BookingReader<BookingChangeBody> = z.strictObject({
    reservationId: id.meta({ description: "The reservation the guest changes.", "x-sim-source": "reservations" }),
    nights: z.number().int().min(1).max(NIGHTS_MAX).meta({ description: "The new number of nights." }),
})

/** The read body of `cancel`. */
export interface BookingCancelBody {
    /** Which reservation. */
    readonly reservationId: string
}

/** The body of `cancel`. */
export const bookingCancelSchema: BookingReader<BookingCancelBody> = z.strictObject({
    reservationId: id.meta({ description: "The reservation the guest cancels.", "x-sim-source": "reservations" }),
})

/** The read body of `messages`. */
export interface BookingMessageBody {
    /** In which conversation. */
    readonly reservationId: string
    /** The words. */
    readonly text: string
    /** A special request the guest chose. */
    readonly topic?: (typeof BOOKING_TOPICS)[number] | undefined
}

/** The body of `messages`. */
export const bookingMessageSchema: BookingReader<BookingMessageBody> = z.strictObject({
    reservationId: id.meta({ description: "The reservation the guest writes about.", "x-sim-source": "reservations" }),
    text: words.min(1).meta({ description: "The words." }),
    topic: z.enum(BOOKING_TOPICS).optional().meta({ description: "A special request the guest chose." }),
})

/** The read body of `flag-phishing`. */
export interface BookingFlagBody {
    /** Which message. */
    readonly messageId: string
}

/** The body of `flag-phishing`. */
export const bookingFlagSchema: BookingReader<BookingFlagBody> = z.strictObject({
    messageId: id.meta({ description: "The message that is flagged.", "x-sim-source": "conversations.messages" }),
})

/** The read body of `reviews`. */
export interface BookingReviewBody {
    /** Which reservation. */
    readonly reservationId: string
    /** Out of ten. */
    readonly score: number
    /** What the guest liked; with no words at all the review has scores only. */
    readonly positive?: string | undefined
    /** What the guest did not like. */
    readonly negative?: string | undefined
    /** The title. */
    readonly headline?: string | undefined
}

/** The body of `reviews`. */
export const bookingReviewSchema: BookingReader<BookingReviewBody> = z.strictObject({
    reservationId: id.meta({ description: "The stay that is reviewed.", "x-sim-source": "reservations" }),
    score: z.number().min(1).max(SCORE_MAX).meta({ description: "Out of ten." }),
    positive: words.optional().meta({ description: "What the guest liked. Without words the review has scores only." }),
    negative: words.optional().meta({ description: "What the guest did not like." }),
    headline: words.optional().meta({ description: "The title of the review." }),
})

/** The read body of `approve-reply`. */
export interface BookingApproveBody {
    /** Which review. */
    readonly reviewId: string
}

/** The body of `approve-reply`. */
export const bookingApproveSchema: BookingReader<BookingApproveBody> = z.strictObject({
    reviewId: id.meta({ description: "The review whose reply is approved.", "x-sim-source": "reviews" }),
})

/** The read body of `answer-guest`. */
export interface BookingGuestAnswerBody {
    /** In which conversation. */
    readonly reservationId: string
    /** The words. */
    readonly text: string
}

/** The body of `answer-guest`. */
export const bookingGuestAnswerSchema: BookingReader<BookingGuestAnswerBody> = z.strictObject({
    reservationId: id.meta({
        description: "The reservation the property writes about.",
        "x-sim-source": "reservations",
    }),
    text: words.min(1).meta({ description: "The words." }),
})

/** The read body of `answer-review`. */
export interface BookingReviewAnswerBody {
    /** Which review. */
    readonly reviewId: string
    /** The reply. */
    readonly text: string
}

/** The body of `answer-review`. */
export const bookingReviewAnswerSchema: BookingReader<BookingReviewAnswerBody> = z.strictObject({
    reviewId: id.meta({ description: "The review the property replies to.", "x-sim-source": "reviews" }),
    text: words.min(1).meta({ description: "The reply." }),
})
