import { z } from "zod"
import type { TravelokaHotelState } from "@/modules/types"

const STATE: z.ZodType<TravelokaHotelState> = z.object({
    hotel: z.object({ hotelCode: z.string(), name: z.string() }),
    rooms: z.array(
        z.object({
            roomTypeCode: z.string(),
            name: z.string(),
            ratePlans: z.array(z.object({ code: z.string(), name: z.string(), nightBeforeTax: z.number() })),
        }),
    ),
    ari: z.array(
        z.object({
            roomTypeCode: z.string(),
            ratePlanCode: z.string(),
            date: z.string(),
            bookingLimit: z.number().nullable(),
            closed: z.boolean(),
            closedToArrival: z.boolean(),
            closedToDeparture: z.boolean(),
        }),
    ),
    bookings: z.array(
        z.object({
            id: z.string(),
            profileId: z.string(),
            guestName: z.string().default(""),
            stay: z.object({
                checkIn: z.string(),
                checkOut: z.string(),
                rooms: z.number(),
                adults: z.number(),
                roomTypeCode: z.string(),
                ratePlanCode: z.string(),
                request: z.string(),
            }),
            status: z.enum(["Commit", "Modify", "Cancel"]),
            accepted: z.boolean().optional(),
            providerRef: z.string().optional(),
            createdAt: z.string(),
        }),
    ),
})

/** The hotel in the vendor's data; nothing for data that is not it. */
export const travelokaStateOf = (data: unknown): TravelokaHotelState | undefined => STATE.safeParse(data).data
