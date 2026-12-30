import { z } from "zod"
import type { BookingProperty } from "@/modules/types"

const RESERVATION = z.object({
    id: z.string(),
    profileId: z.string(),
    createdAt: z.string(),
    changedAt: z.string(),
    status: z.enum(["new", "modified", "cancelled"]),
    guest: z.object({ givenName: z.string(), surname: z.string(), countryCode: z.string() }),
    room: z.object({
        name: z.string(),
        arrival: z.string(),
        departure: z.string(),
        guests: z.number(),
        nightly: z.number(),
    }),
})

const CONVERSATION = z.object({
    reservationId: z.string(),
    profileId: z.string(),
    messages: z.array(
        z.object({
            id: z.string(),
            from: z.enum(["guest", "property"]),
            text: z.string(),
            at: z.string(),
            isRedacted: z.boolean(),
        }),
    ),
})

const REVIEW = z.object({
    id: z.string(),
    reservationId: z.string(),
    createdAt: z.string(),
    score: z.number(),
    content: z.object({ headline: z.string(), positive: z.string(), negative: z.string() }).nullable(),
    reply: z.object({ text: z.string(), isApproved: z.boolean() }).nullable(),
})

const STATE: z.ZodType<BookingProperty> = z.object({
    propertyId: z.number(),
    propertyName: z.string(),
    reservations: z.array(RESERVATION),
    conversations: z.array(CONVERSATION),
    reviews: z.array(REVIEW),
})

/** The property in the vendor's data; nothing for data that is not it. */
export const bookingStateOf = (data: unknown): BookingProperty | undefined => STATE.safeParse(data).data
