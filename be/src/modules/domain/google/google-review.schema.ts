import { z } from "zod"
import type { GoogleReader } from "./google.schema"

const TEXT_MAX = 10_000
const ID_MAX = 1024
/** What Google allows in one answer to a review, in bytes of UTF-8. */
const REPLY_MAX_BYTES = 4096
const LOCATIONS_MAX = 50
const STARS_MAX = 5

const id = z.string().max(ID_MAX)

/** The body of an answer to a review. */
export interface GoogleReplyBody {
    /** The words of the owner. */
    readonly comment: string
}

/** The body of an answer: some words, and no more bytes than Google takes; a Vietnamese letter counts two or three. */
export const googleReplySchema: GoogleReader<GoogleReplyBody> = z.object({
    comment: z
        .string()
        .max(REPLY_MAX_BYTES)
        .refine((comment) => comment.trim() !== "" && Buffer.byteLength(comment) <= REPLY_MAX_BYTES),
})

/** The body of `locations:batchGetReviews`. */
export interface GoogleReviewBatchBody {
    /** Full names, `accounts/<account>/locations/<location>`. */
    readonly locationNames: ReadonlyArray<string>
    /** Reviews a page. */
    readonly pageSize?: number | undefined
    /** Where the page before ended. */
    readonly pageToken?: string | undefined
    /** The order of the list. */
    readonly orderBy?: string | undefined
    /** Leave out reviews without words. */
    readonly ignoreRatingOnlyReviews?: boolean | undefined
}

/** The body of `locations:batchGetReviews`. */
export const googleReviewBatchSchema: GoogleReader<GoogleReviewBatchBody> = z.object({
    locationNames: z.array(id).min(1).max(LOCATIONS_MAX),
    pageSize: z.number().int().optional(),
    pageToken: id.optional(),
    orderBy: id.optional(),
    ignoreRatingOnlyReviews: z.boolean().optional(),
})

/** Where a page of reviews ended: the last review it gave, by what lists are sorted by. */
export interface GoogleReviewCursor {
    /** A hash of the list the token belongs to: its order and its locations. */
    readonly list: string
    /** The stars of that review. */
    readonly stars: number
    /** The time of its last change. */
    readonly updated: string
    /** Its location and id. */
    readonly key: string
}

/** What a page token of a review list holds. */
export const googleReviewCursorSchema: GoogleReader<GoogleReviewCursor> = z.strictObject({
    list: id,
    stars: z.number(),
    updated: id,
    key: id,
})

const locationId = id.meta({ description: "The business location.", "x-sim-source": "locations" })
const profileId = id.meta({ description: "The customer.", "x-sim-source": "profiles" })

/** The read body of `reviews`. */
export interface GoogleReviewActionBody {
    /** The location. */
    readonly locationId: string
    /** The customer. */
    readonly profileId: string
    /** 1 to 5. */
    readonly stars: number
    /** The words; stars only when absent. */
    readonly comment?: string | undefined
    /** True takes back the review this person has and writes another, instead of changing it. */
    readonly isNew?: boolean | undefined
}

/** The body of `reviews`. */
export const googleReviewActionSchema: GoogleReader<GoogleReviewActionBody> = z.strictObject({
    locationId,
    profileId,
    stars: z.number().int().min(1).max(STARS_MAX).meta({ description: "Stars, 1 to 5." }),
    comment: z
        .string()
        .max(TEXT_MAX)
        .optional()
        .meta({ description: "The words of the review; a review of stars only when absent." }),
    isNew: z.boolean().optional().meta({
        description: "True deletes the review this person has and writes a new one; without it that review changes.",
    }),
})

/** The read body of `reviews-delete`. */
export interface GoogleReviewDeleteBody {
    /** The location. */
    readonly locationId: string
    /** The customer. */
    readonly profileId: string
}

/** The body of `reviews-delete`. */
export const googleReviewDeleteSchema: GoogleReader<GoogleReviewDeleteBody> = z.strictObject({ locationId, profileId })

/** The read body of `sample-answer`. */
export interface GoogleSampleBody {
    /** The location. */
    readonly locationId: string
    /** The customer whose review is answered. */
    readonly profileId: string
    /** The words. */
    readonly text: string
}

/** The body of `sample-answer`. */
export const googleSampleSchema: GoogleReader<GoogleSampleBody> = z.strictObject({
    locationId,
    profileId,
    text: z.string().min(1).max(TEXT_MAX).meta({ description: "The words of the sample." }),
})
