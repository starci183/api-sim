import type { BookingConversation, BookingReservation, BookingReview, BookingToken } from "./booking.contracts"

/** The data of one property: one shop of the simulator. */
export interface BookingStore {
    /** The property id the calls name. */
    propertyId: number
    /** What the property is called. */
    propertyName: string
    /** The reservations, the oldest first. */
    reservations: Array<BookingReservation>
    /** One conversation per reservation. */
    conversations: Array<BookingConversation>
    /** The reviews, the oldest first. */
    reviews: Array<BookingReview>
    /** The tokens that may still be good. */
    tokens: Array<BookingToken>
    /** When tokens were asked for, within the last hour. */
    tokenCalls: Array<string>
}
