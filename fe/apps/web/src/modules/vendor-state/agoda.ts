import { z } from "zod"

/** The last thing said in the thread of a booking. */
export interface AgodaStateMessage {
    readonly sender: string
    readonly content: string
}

/** One booking the hotel holds, as the desk shows it. */
export interface AgodaStateBooking {
    readonly id: string
    readonly status: string
    /** `YYYY-MM-DD`. */
    readonly arrival: string
    /** `YYYY-MM-DD`. */
    readonly departure: string
    readonly adults: number
    readonly profileId: string
    /** 1 once the hotel acknowledged it. */
    readonly acknowledge: number
    /** The last message of its thread, or null while there is none. */
    readonly last: AgodaStateMessage | null
}

const MESSAGE = z.object({ sender: z.string(), content: z.string() })

const STATE = z.object({
    bookings: z.array(
        z.object({
            id: z.string(),
            status: z.string(),
            arrival: z.string(),
            departure: z.string(),
            adults: z.number(),
            profileId: z.string(),
            acknowledge: z.number(),
        }),
    ),
    conversations: z.array(z.object({ bookingId: z.string(), messages: z.array(MESSAGE) })),
})

/** The bookings in Agoda's data, in the vendor's order, newest first; undefined until the data is read. */
export const agodaBookingsOf = (data: unknown): ReadonlyArray<AgodaStateBooking> | undefined => {
    const read = STATE.safeParse(data).data
    return read?.bookings.map((booking) => ({
        ...booking,
        last: read.conversations.find((each) => each.bookingId === booking.id)?.messages.at(-1) ?? null,
    }))
}
