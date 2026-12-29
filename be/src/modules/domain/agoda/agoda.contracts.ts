/** Who wrote a message of a thread. */
export type AgodaSender = "property" | "guest" | "agoda"

/** One message of a thread. */
export interface AgodaMessage {
    /** A signed 64-bit number as a decimal string. */
    readonly id: string
    /** Who wrote it. */
    readonly sender: AgodaSender
    /** `free_text` for what a person wrote. */
    readonly type: string
    /** The words. */
    readonly content: string
    /** ISO 8601 UTC time it was sent. */
    readonly at: string
    /** The attachments it carries. */
    readonly attachmentIds: ReadonlyArray<string>
    /** Webhook that reported it, or the token request before it; null when none was queued. */
    deliveryId: string | null
}

/** The unread counters of the two people of a thread. */
export interface AgodaUnread {
    /** Messages the property has not read. */
    property: number
    /** Messages the guest has not read. */
    guest: number
}

/** The thread of one booking. */
export interface AgodaConversation {
    /** A decimal string. */
    readonly id: string
    /** The booking it is about. */
    readonly bookingId: string
    /** ISO 8601 UTC time after which the property may no longer write. */
    writableUntil: string
    /** Who has not read what. */
    readonly unread: AgodaUnread
    /** Every message, oldest first. */
    readonly messages: Array<AgodaMessage>
}

/** The state of a booking, in the words of the XML calls. */
export type AgodaBookingStatus = "ConfirmBooking" | "AmendBooking" | "CancelBooking"

/** One made-up booking. */
export interface AgodaBooking {
    /** A decimal string of up to fifteen digits. */
    readonly id: string
    /** ISO 8601 UTC time it was made. */
    readonly createdAt: string
    /** ISO 8601 UTC time of the latest change. */
    lastAction: string
    /** Where it stands. */
    status: AgodaBookingStatus
    /** 1 once the property confirmed it in the partner portal. */
    acknowledge: 0 | 1
    /** `YYYY-MM-DD`. */
    arrival: string
    /** `YYYY-MM-DD`. */
    departure: string
    /** Guests of eighteen or more. */
    adults: number
    /** The guest who booked. */
    readonly profileId: string
    /** The name of the guest, as it stood when the booking was made. */
    readonly guestName: string
    /** Price of one night in whole units of `currency`. */
    readonly nightly: number
    /** ISO 4217 code of the prices. */
    readonly currency: string
}

/** One token the app was given. */
export interface AgodaToken {
    /** The value of `Authorization: Bearer`. */
    readonly value: string
    /** ISO 8601 UTC time it stops working. */
    readonly expiresAt: string
    /** False once expired from the control screens. */
    valid: boolean
}

/** Everything the Agoda simulator holds for one shop. */
export interface AgodaState {
    /** The name of the property in booking answers. */
    propertyName: string
    /** The id of the property, from the shop's account at Agoda. */
    propertyId: string
    /** The id of the kept photo of the property, or null. */
    propertyLogo: string | null
    /** The street address of the property; empty for none. */
    propertyAddress: string
    /** Bookings, newest first. */
    bookings: Array<AgodaBooking>
    /** Threads with guests. */
    readonly conversations: Array<AgodaConversation>
    /** Tokens handed out, newest last. */
    tokens: Array<AgodaToken>
}

/** What a new booking is made from. */
export interface AgodaBookingDraft {
    /** Who books. */
    readonly profileId: string
    /** `YYYY-MM-DD`; a week from now when absent. */
    readonly arrival?: string | undefined
    /** One night when absent. */
    readonly nights?: number | undefined
    /** Two when absent. */
    readonly adults?: number | undefined
}

/** What a new message is made from. */
export interface AgodaMessageDraft {
    /** Who writes. */
    readonly sender: AgodaSender
    /** The words. */
    readonly content: string
    /** Attachments uploaded before. */
    readonly attachmentIds?: ReadonlyArray<string> | undefined
}
