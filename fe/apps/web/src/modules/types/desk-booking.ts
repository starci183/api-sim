/** Where a reservation stands. */
export type BookingStateStatus = "new" | "modified" | "cancelled"

/** One reservation of the property, with its days and its money written as the app writes them. */
export interface BookingStateReservation {
    readonly id: string
    readonly profileId: string
    /** When it last changed, to order by, and that day written. */
    readonly changedAt: string
    readonly changedDay: string
    readonly status: BookingStateStatus
    readonly guestName: string
    /** Two capitals. */
    readonly country: string
    readonly room: string
    readonly guests: number
    readonly nights: number
    readonly arrival: string
    readonly departure: string
    /** The first and the last day, short. */
    readonly stay: string
    /** The two days as `YYYY-MM-DD`, to lay them on the calendar. */
    readonly arrivalDay: string
    readonly departureDay: string
    /** The arrival written in full, and both days with the year. */
    readonly arrivalLong: string
    readonly range: string
    readonly total: string
}

/** One message of a conversation. */
export interface BookingStateMessage {
    readonly id: string
    readonly from: "guest" | "property"
    readonly text: string
    /** The time it was written, and its day, short. */
    readonly time: string
    readonly date: string
    /** When, to order by and to say how long ago. */
    readonly at: string
    readonly isRedacted: boolean
}

/** The conversation of one reservation. */
export interface BookingStateConversation {
    readonly reservationId: string
    readonly messages: ReadonlyArray<BookingStateMessage>
}

/** What a guest wrote in a review. */
export interface BookingStateWords {
    readonly headline: string
    readonly positive: string
    readonly negative: string
}

/** The property's reply to a review. */
export interface BookingStateReply {
    readonly text: string
    readonly isApproved: boolean
}

/** One review of a stay. */
export interface BookingStateReview {
    readonly id: string
    readonly reservationId: string
    /** When it was written, to order by, and that day written. */
    readonly createdAt: string
    readonly createdDay: string
    readonly score: number
    /** The score with one decimal, and the word the app puts on it. */
    readonly scoreText: string
    readonly word: "awesome" | "good" | "fair"
    /** Null for a review with a score only. */
    readonly words: BookingStateWords | null
    readonly reply: BookingStateReply | null
}

/** The data of one property. */
export interface BookingStateData {
    readonly reservations: ReadonlyArray<BookingStateReservation>
    readonly conversations: ReadonlyArray<BookingStateConversation>
    readonly reviews: ReadonlyArray<BookingStateReview>
}

/** A reservation as the simulator holds it. */
export interface BookingRawReservation {
    readonly id: string
    readonly profileId: string
    readonly createdAt: string
    readonly changedAt: string
    readonly status: BookingStateStatus
    readonly guest: BookingRawGuest
    readonly room: BookingRawRoom
}

/** Who booked. */
export interface BookingRawGuest {
    readonly givenName: string
    readonly surname: string
    readonly countryCode: string
}

/** The room that is booked. */
export interface BookingRawRoom {
    readonly name: string
    readonly arrival: string
    readonly departure: string
    readonly guests: number
    /** The price of a night in cents. */
    readonly nightly: number
}

/** A message as the simulator holds it. */
export interface BookingRawMessage {
    readonly id: string
    readonly from: "guest" | "property"
    readonly text: string
    readonly at: string
    readonly isRedacted: boolean
}

/** A conversation as the simulator holds it. */
export interface BookingRawConversation {
    readonly reservationId: string
    readonly profileId: string
    readonly messages: ReadonlyArray<BookingRawMessage>
}

/** A review as the simulator holds it. */
export interface BookingRawReview {
    readonly id: string
    readonly reservationId: string
    readonly createdAt: string
    readonly score: number
    readonly content: BookingStateWords | null
    readonly reply: BookingStateReply | null
}

/** The property as the simulator holds it. */
export interface BookingProperty {
    readonly propertyId: number
    readonly propertyName: string
    readonly reservations: ReadonlyArray<BookingRawReservation>
    readonly conversations: ReadonlyArray<BookingRawConversation>
    readonly reviews: ReadonlyArray<BookingRawReview>
}
