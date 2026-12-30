/** Where a reservation stands, as the B.XML pull names it. */
export type BookingStatus = "new" | "modified" | "cancelled"

/** Which queue of the OTA calls holds a reservation: the new ones, or the changed and cancelled ones. */
export type BookingQueue = "new" | "modify"

/** The guest of a reservation. */
export interface BookingGuest {
    /** The given name. */
    readonly givenName: string
    /** The family name. */
    readonly surname: string
    /** An invented address at `guest.example.test`, as Booking.com gives an alias. */
    readonly email: string
    /** Two letters. */
    readonly countryCode: string
}

/** The one room of a simulated reservation. */
export interface BookingRoom {
    /** The id of the room of this reservation. */
    readonly roomReservationId: string
    /** The room type of the property. */
    readonly typeCode: number
    /** The name of the room type. */
    readonly name: string
    /** The first night, `YYYY-MM-DD`. */
    arrival: string
    /** The day of departure, `YYYY-MM-DD`. */
    departure: string
    /** How many people. */
    guests: number
    /** The rate plan. */
    readonly ratePlan: number
    /** The price of a night in cents. */
    readonly nightly: number
}

/** One reservation of the property. */
export interface BookingReservation {
    /** Ten digits. */
    readonly id: string
    /** The guest and the number, as a list of the screen names it. */
    readonly title: string
    /** The person of the simulator who booked. */
    readonly profileId: string
    /** When it was booked. */
    readonly createdAt: string
    /** When it last changed. */
    changedAt: string
    /** New, changed or cancelled. */
    status: BookingStatus
    /** The queue it waits in, or null once the app acknowledged it. */
    ackPending: BookingQueue | null
    /** Since when it waits; after half an hour the property would get an e-mail. */
    pendingSince: string
    /** Changes with every message; an acknowledgement must send it when the property asks for response tokens. */
    responseToken: string
    /** True once it waited too long and the fallback e-mail went out. */
    isFallbackSent: boolean
    /** The guest. */
    readonly guest: BookingGuest
    /** The room. */
    readonly room: BookingRoom
}

/** One message of a conversation. */
export interface BookingMessage {
    /** A UUID. */
    readonly id: string
    /** Who wrote it. */
    readonly from: "guest" | "property"
    /** `self_service_event` when the guest chose a topic. */
    readonly type: "free_text" | "self_service_event"
    /** The words. */
    readonly text: string
    /** When. */
    readonly at: string
    /** True once it was flagged and removed. */
    isRedacted: boolean
    /** The special request a self service event is about. */
    readonly topic: string | null
    /** True while `/messages/latest` still holds it. */
    isQueued: boolean
    /** The webhook that told of it, or null. */
    deliveryId: string | null
}

/** The conversation of one reservation. */
export interface BookingConversation {
    /** A UUID. */
    readonly id: string
    /** The reservation it is about. */
    readonly reservationId: string
    /** The person of the simulator who writes. */
    readonly profileId: string
    /** The guest's id as a participant. */
    readonly guestId: string
    /** The property's id as a participant. */
    readonly propertyParticipantId: string
    /** The messages, the oldest first. */
    readonly messages: Array<BookingMessage>
}

/** The words of a review; a review with scores only has none. */
export interface BookingReviewContent {
    /** Two letters. */
    readonly language: string
    /** The title. */
    readonly headline: string
    /** What the guest liked. */
    readonly positive: string
    /** What the guest did not like. */
    readonly negative: string
}

/** A reply of the property to a review; it shows only once Booking.com approved it. */
export interface BookingReply {
    /** The words. */
    readonly text: string
    /** When the property wrote it. */
    at: string
    /** False while it is in moderation. */
    isApproved: boolean
}

/** One review of a stay. */
export interface BookingReview {
    /** The id the reply call takes. */
    readonly id: string
    /** The guest and the score, as a list of the screen names it. */
    readonly title: string
    /** The reservation it is about. */
    readonly reservationId: string
    /** The person of the simulator who wrote it. */
    readonly profileId: string
    /** When. */
    readonly createdAt: string
    /** When it last changed. */
    changedAt: string
    /** The words, or null for scores only. */
    readonly content: BookingReviewContent | null
    /** The score out of ten. */
    readonly score: number
    /** The reply, or null. */
    reply: BookingReply | null
}

/** A token given to the app. */
export interface BookingToken {
    /** The text the app sends as a bearer. */
    readonly jwt: string
    /** One hour after it was given. */
    readonly expiresAt: string
}

/** The special requests a guest can choose, as `self_service_topic` names them. */
export const BOOKING_TOPICS = [
    "checkin",
    "checkout",
    "parking",
    "bed_type",
    "extra_crib",
    "extra_bed",
    "free_text_parking",
] as const
