import { z } from "zod"

const ID_MAX = 200
const NIGHTS_MAX = 30

const id = z.string().min(1).max(ID_MAX)

/** A schema that reads a `T`. */
export type TravelokaReader<T> = z.ZodType<T>

/** What `book` and `check` are told about a stay. */
export interface TravelokaLookBody {
    /** Who. */
    readonly profileId: string
    /** The room kind. */
    readonly roomTypeCode?: string | undefined
    /** Nights. */
    readonly nights?: number | undefined
    /** Rooms. */
    readonly rooms?: number | undefined
    /** Adults per room. */
    readonly adults?: number | undefined
    /** A request to the hotel. */
    readonly request?: string | undefined
}

const nights = z.number().int().min(1).max(NIGHTS_MAX)

/** The body of `book` and of `check-availability`. */
export const travelokaLookSchema: TravelokaReader<TravelokaLookBody> = z.strictObject({
    profileId: id.meta({ description: "The traveller.", "x-sim-source": "profiles" }),
    roomTypeCode: z.enum(["501", "502"]).optional().meta({ description: "The room.", default: "501" }),
    nights: nights.optional().meta({ description: "How many nights, from two weeks ahead.", default: 2 }),
    rooms: z.number().int().min(1).max(5).optional().meta({ description: "How many rooms.", default: 1 }),
    adults: z.number().int().min(1).max(4).optional().meta({ description: "Adults per room.", default: 2 }),
    request: z.string().max(500).optional().meta({ description: "What the guest asks of the hotel." }),
})

/** Which booking a traveller means. */
export interface TravelokaWhichBody {
    /** The booking; the traveller's newest when absent. */
    readonly bookingId?: string | undefined
    /** The traveller. */
    readonly profileId?: string | undefined
}

/** The read body of `change`. */
export interface TravelokaChangeBody extends TravelokaWhichBody {
    /** The new number of nights. */
    readonly nights?: number | undefined
    /** A request to the hotel. */
    readonly request?: string | undefined
}

const booking = id.meta({ description: "The booking.", "x-sim-source": "bookings" })

/** The body of `change`. */
export const travelokaChangeSchema: TravelokaReader<TravelokaChangeBody> = z.strictObject({
    bookingId: booking.optional(),
    profileId: id
        .optional()
        .meta({ description: "The traveller, whose newest booking is meant.", "x-sim-source": "profiles" }),
    nights: nights.optional().meta({ description: "The new number of nights; one more when absent." }),
    request: z.string().max(500).optional().meta({ description: "What the guest asks of the hotel." }),
})

/** The read body of `cancel` and `repeat`. */
export interface TravelokaBookingBody {
    /** Which booking. */
    readonly bookingId: string
}

/** The body of `cancel` and `repeat`. */
export const travelokaBookingSchema: TravelokaReader<TravelokaBookingBody> = z.strictObject({ bookingId: booking })

/** The body of `cancel`. */
export const travelokaCancelSchema: TravelokaReader<TravelokaWhichBody> = z.strictObject({
    bookingId: booking.optional(),
    profileId: id
        .optional()
        .meta({ description: "The traveller, whose newest booking is meant.", "x-sim-source": "profiles" }),
})
