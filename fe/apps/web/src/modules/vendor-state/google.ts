import { z } from "zod"

/** What the shop answered under a review. */
interface GoogleStateReply {
    readonly comment: string
    readonly updated: string
}

/** A review, as Google's data holds it. */
export interface GoogleStateReview {
    readonly id: string
    /** The played person who wrote it, or null for a customer nobody can play. */
    readonly profileId: string | null
    readonly displayName: string
    readonly isAnonymous: boolean
    readonly stars: number
    readonly comment: string
    readonly created: string
    readonly updated: string
    readonly reply: GoogleStateReply | null
}

/** A location and its reviews. */
interface GoogleStatePlace {
    readonly id: string
    readonly reviews: ReadonlyArray<GoogleStateReview>
}

const STATE = z.object({
    locations: z.array(
        z.object({
            id: z.string(),
            reviews: z.array(
                z.object({
                    id: z.string(),
                    profileId: z.string().nullable(),
                    displayName: z.string(),
                    isAnonymous: z.boolean(),
                    stars: z.number(),
                    comment: z.string(),
                    created: z.string(),
                    updated: z.string(),
                    reply: z.object({ comment: z.string(), updated: z.string() }).nullable(),
                }),
            ),
        }),
    ),
})

/** The shop's place in Google's data, or nothing until it is read. */
export const googlePlaceOf = (data: unknown): GoogleStatePlace | undefined => STATE.safeParse(data).data?.locations[0]
