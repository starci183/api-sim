import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Trip.com simulator. */
export enum TripErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TRIP_INPUT_INVALID",
    /** There is no such profile. */
    ProfileMissing = "TRIP_PROFILE_MISSING",
    /** There is no such booking. */
    BookingMissing = "TRIP_BOOKING_MISSING",
    /** The act came after the booking was cancelled, so nothing more is done with it. */
    BookingCancelled = "TRIP_BOOKING_CANCELLED",
    /** The booking has its answer. */
    BookingAnswered = "TRIP_BOOKING_ANSWERED",
    /** The chat is not open. */
    ChatClosed = "TRIP_CHAT_CLOSED",
}

/** How each Trip.com code travels. */
export const TRIP_ERROR_KINDS: Record<TripErrorCode, ErrorKind> = {
    [TripErrorCode.InputInvalid]: "invalid",
    [TripErrorCode.ProfileMissing]: "invalid",
    [TripErrorCode.BookingMissing]: "invalid",
    [TripErrorCode.BookingCancelled]: "invalid",
    [TripErrorCode.BookingAnswered]: "invalid",
    [TripErrorCode.ChatClosed]: "invalid",
}

/** The one error class of the Trip.com simulator. */
export class TripError extends DomainError<TripErrorCode> {}
