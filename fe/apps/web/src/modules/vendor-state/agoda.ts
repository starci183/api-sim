import { z } from "zod"
import type { AgodaStateData } from "@/modules/types"

const STATE = z.object({
    propertyName: z.string(),
    propertyId: z.string(),
    propertyLogo: z.string().nullable(),
    propertyAddress: z.string(),
    bookings: z.array(
        z.object({
            id: z.string(),
            createdAt: z.string(),
            status: z.string(),
            acknowledge: z.number(),
            arrival: z.string(),
            departure: z.string(),
            adults: z.number(),
            profileId: z.string(),
            guestName: z.string(),
            nightly: z.number(),
            currency: z.string(),
        }),
    ),
    conversations: z.array(
        z.object({
            id: z.string(),
            bookingId: z.string(),
            unread: z.object({ property: z.number() }),
            messages: z.array(z.object({ id: z.string(), sender: z.string(), content: z.string(), at: z.string() })),
        }),
    ),
})

/** The property, its bookings and their threads in Agoda's data; undefined until the data is read. */
export const agodaStateOf = (data: unknown): AgodaStateData | undefined => STATE.safeParse(data).data
