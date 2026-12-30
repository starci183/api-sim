import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Agoda simulator. */
export enum AgodaErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "AGODA_INPUT_INVALID",
    /** There is no such booking. */
    BookingMissing = "AGODA_BOOKING_MISSING",
    /** The act came after the booking was cancelled, so nothing more is done with it. */
    BookingCancelled = "AGODA_BOOKING_CANCELLED",
    /** There is no such profile. */
    ProfileMissing = "AGODA_PROFILE_MISSING",
}

/** How each Agoda code travels. */
export const AGODA_ERROR_KINDS: Record<AgodaErrorCode, ErrorKind> = {
    [AgodaErrorCode.InputInvalid]: "invalid",
    [AgodaErrorCode.BookingMissing]: "invalid",
    [AgodaErrorCode.BookingCancelled]: "invalid",
    [AgodaErrorCode.ProfileMissing]: "invalid",
}

/** The one error class of the Agoda simulator. */
export class AgodaError extends DomainError<AgodaErrorCode> {}
