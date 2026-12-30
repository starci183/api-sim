import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Booking.com simulator. */
export enum BookingErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "BOOKING_INPUT_INVALID",
}

/** How each Booking.com code travels. */
export const BOOKING_ERROR_KINDS: Record<BookingErrorCode, ErrorKind> = {
    [BookingErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Booking.com simulator. */
export class BookingError extends DomainError<BookingErrorCode> {}
