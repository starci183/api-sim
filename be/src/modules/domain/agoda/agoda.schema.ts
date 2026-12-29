import { z } from "zod"

const ID_MAX = 200
const TEXT_MAX = 10_000
const ATTACHMENTS_MAX = 10

const id = z.string().max(ID_MAX)
const bookingId = id.meta({ description: "A booking of this hotel.", "x-sim-source": "bookings" })

/** A schema that reads a `T`. */
export type AgodaReader<T> = z.ZodType<T>

/** The message a send carries. */
export interface AgodaSendMessage {
    /** The words. */
    readonly content?: string | undefined
    /** Attachments uploaded before. */
    readonly attachment_ids?: ReadonlyArray<string> | undefined
}

/** The body a send carries. */
export interface AgodaSendBody {
    /** The one message. */
    readonly message: AgodaSendMessage
}

/** The body of a send: unknown members are refused. */
export const agodaSendSchema: AgodaReader<AgodaSendBody> = z.strictObject({
    message: z.strictObject({
        content: z.string().max(TEXT_MAX).optional(),
        attachment_ids: z.array(id).max(ATTACHMENTS_MAX).optional(),
    }),
})

const day = z.iso.date().max(10)

/** The read body of `book`. */
export interface AgodaBookBody {
    /** Who books. */
    readonly profileId: string
    /** Arrival day. */
    readonly arrival?: string | undefined
    /** Nights. */
    readonly nights?: number | undefined
    /** Adults. */
    readonly adults?: number | undefined
}

/** The body of `book`. */
export const agodaBookSchema: AgodaReader<AgodaBookBody> = z.strictObject({
    profileId: id.meta({ description: "The guest who books.", "x-sim-source": "profiles" }),
    arrival: day.optional().meta({ description: "Arrival day; a week from now when absent." }),
    nights: z.number().int().min(1).max(30).optional().meta({ description: "Nights of the stay.", default: 1 }),
    adults: z.number().int().min(1).max(8).optional().meta({ description: "Adults.", default: 2 }),
})

/** The read body of `change`. */
export interface AgodaChangeBody {
    /** The booking. */
    readonly bookingId: string
    /** New arrival day. */
    readonly arrival?: string | undefined
    /** New number of nights. */
    readonly nights?: number | undefined
    /** New number of adults. */
    readonly adults?: number | undefined
}

/** The body of `change`. */
export const agodaChangeSchema: AgodaReader<AgodaChangeBody> = z.strictObject({
    bookingId,
    arrival: day.optional().meta({ description: "New arrival day; the present one when absent." }),
    nights: z.number().int().min(1).max(30).optional().meta({ description: "New number of nights." }),
    adults: z.number().int().min(1).max(8).optional().meta({ description: "New number of adults." }),
})

/** The read body of `cancel` and `acknowledge`. */
export interface AgodaBookingBody {
    /** The booking. */
    readonly bookingId: string
}

/** The body of `cancel` and `acknowledge`. */
export const agodaBookingSchema: AgodaReader<AgodaBookingBody> = z.strictObject({ bookingId })

/** The read body of `messages`. */
export interface AgodaMessageBody {
    /** The booking. */
    readonly bookingId: string
    /** The words. */
    readonly text: string
    /** Who writes. */
    readonly sender?: "guest" | "agoda" | "property" | undefined
}

/** The body of `messages`. */
export const agodaMessageSchema: AgodaReader<AgodaMessageBody> = z.strictObject({
    bookingId,
    text: z.string().min(1).max(2800).meta({ description: "The words." }),
    sender: z.enum(["guest", "agoda", "property"]).optional().meta({ description: "Who writes.", default: "guest" }),
})
