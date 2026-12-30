import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Booking.com simulator. */
export enum BookingErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "BOOKING_INPUT_INVALID",
    /** There is no such reservation. */
    ReservationMissing = "BOOKING_RESERVATION_MISSING",
    /** The reservation has no conversation. */
    ConversationMissing = "BOOKING_CONVERSATION_MISSING",
    /** There is no such profile. */
    ProfileMissing = "BOOKING_PROFILE_MISSING",
    /** The act came after the reservation was cancelled, so nothing more is done with it. */
    ReservationCancelled = "BOOKING_RESERVATION_CANCELLED",
    /** There is no such message. */
    MessageMissing = "BOOKING_MESSAGE_MISSING",
    /** The stay has a review. */
    StayReviewed = "BOOKING_STAY_REVIEWED",
    /** The review has no reply to approve. */
    ReplyMissing = "BOOKING_REPLY_MISSING",
    /** The conversation is read only. */
    ConversationClosed = "BOOKING_CONVERSATION_CLOSED",
    /** There is no such review. */
    ReviewMissing = "BOOKING_REVIEW_MISSING",
    /** A review of scores only takes no reply. */
    ReviewWordless = "BOOKING_REVIEW_WORDLESS",
    /** The review has a reply. */
    ReviewReplied = "BOOKING_REVIEW_REPLIED",
}

/** How each Booking.com code travels. */
export const BOOKING_ERROR_KINDS: Record<BookingErrorCode, ErrorKind> = {
    [BookingErrorCode.InputInvalid]: "invalid",
    [BookingErrorCode.ReservationMissing]: "invalid",
    [BookingErrorCode.ConversationMissing]: "invalid",
    [BookingErrorCode.ProfileMissing]: "invalid",
    [BookingErrorCode.ReservationCancelled]: "invalid",
    [BookingErrorCode.MessageMissing]: "invalid",
    [BookingErrorCode.StayReviewed]: "invalid",
    [BookingErrorCode.ReplyMissing]: "invalid",
    [BookingErrorCode.ConversationClosed]: "invalid",
    [BookingErrorCode.ReviewMissing]: "invalid",
    [BookingErrorCode.ReviewWordless]: "invalid",
    [BookingErrorCode.ReviewReplied]: "invalid",
}

/** The one error class of the Booking.com simulator. */
export class BookingError extends DomainError<BookingErrorCode> {}
