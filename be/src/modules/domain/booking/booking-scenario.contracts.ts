import type { BookingStore } from "./booking-store.contracts"
import type {
    BookingApproveBody,
    BookingBookBody,
    BookingCancelBody,
    BookingChangeBody,
    BookingMessageBody,
    BookingReviewBody,
} from "./booking.schema"

/** The actions a story uses, each with its input. */
export interface BookingScenarioActions {
    /** A guest books. */
    readonly book: BookingBookBody
    /** The guest changes the nights. */
    readonly change: BookingChangeBody
    /** The guest cancels. */
    readonly cancel: BookingCancelBody
    /** The guest writes. */
    readonly messages: BookingMessageBody
    /** The guest reviews the stay. */
    readonly reviews: BookingReviewBody
    /** Booking.com approves the reply to a review. */
    readonly "approve-reply": BookingApproveBody
}

/** Booking.com as a story may touch it. */
export interface BookingPlace {
    /** The vendor id. */
    readonly id: "booking"
    /** The data of the shop's property. */
    readonly state: BookingStore
    /** What can be done. */
    readonly actions: BookingScenarioActions
}
