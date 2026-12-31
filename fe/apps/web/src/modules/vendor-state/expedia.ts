import { z } from "zod"
import type { ExpediaStateData } from "@/modules/types"

const STATE = z.object({
    propertyName: z.string(),
    propertyId: z.string(),
    propertyAddress: z.string(),
    reservations: z.array(
        z.object({
            id: z.string(),
            status: z.string(),
            checkInDate: z.string(),
            checkOutDate: z.string(),
            adultCount: z.number(),
            profileId: z.string(),
            firstName: z.string(),
            lastName: z.string(),
            confirmationCode: z.string().nullable(),
            checkedInAt: z.string().nullable(),
            waiverToken: z.string().nullable(),
            nightly: z.number(),
            currency: z.string(),
            specialRequest: z.string().nullable(),
            createdAt: z.string(),
        }),
    ),
    threads: z.array(
        z.object({
            id: z.string(),
            reservationId: z.string(),
            messages: z.array(
                z.object({ id: z.string(), fromRole: z.string(), body: z.string(), createdAt: z.string() }),
            ),
        }),
    ),
    reviews: z.array(
        z.object({
            id: z.string(),
            reservationId: z.string(),
            status: z.string(),
            title: z.string(),
            body: z.string(),
            rating: z.number(),
            createdAt: z.string(),
            response: z.object({ status: z.string(), body: z.string() }).nullable(),
        }),
    ),
})

/** The property, its reservations, threads and reviews in Expedia's data; undefined until the data is read. */
export const expediaStateOf = (data: unknown): ExpediaStateData | undefined => STATE.safeParse(data).data
