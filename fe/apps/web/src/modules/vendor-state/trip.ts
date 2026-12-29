import { z } from "zod"
import type { TripHotelState } from "@/modules/types"

const STAY = z.object({
    checkIn: z.string(),
    checkOut: z.string(),
    rooms: z.number(),
    adults: z.number(),
    roomTypeCode: z.string(),
    remark: z.string(),
})

const STATE: z.ZodType<TripHotelState> = z.object({
    property: z.object({ hotelCode: z.string(), name: z.string() }),
    rooms: z.array(z.object({ roomTypeCode: z.string(), name: z.string(), nightBeforeTax: z.number() })),
    bookings: z.array(
        z.object({
            tripReservationId: z.string(),
            profileId: z.string(),
            guestName: z.string().default(""),
            stay: STAY,
            status: z.enum(["Pending", "Reserved", "Failed", "OnHold", "Cancelled"]),
            cancelAsked: z.boolean().optional(),
            hotelConfirmationNo: z.string(),
            createdAt: z.string(),
        }),
    ),
    chats: z.array(
        z.object({
            chatGroupId: z.string(),
            profileId: z.string(),
            guestName: z.string().default(""),
            reservationId: z.string(),
            closed: z.boolean(),
            messages: z.array(
                z.object({
                    id: z.string(),
                    from: z.enum(["Guest", "HotelCustomerService", "System"]),
                    content: z.record(z.string(), z.unknown()),
                    at: z.string(),
                }),
            ),
        }),
    ),
})

/** The hotel in the vendor's data; nothing for data that is not it. */
export const tripStateOf = (data: unknown): TripHotelState | undefined => STATE.safeParse(data).data
