import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Traveloka simulator. */
export enum TravelokaErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TRAVELOKA_INPUT_INVALID",
    /** There is no such profile. */
    ProfileMissing = "TRAVELOKA_PROFILE_MISSING",
    /** There is no such booking. */
    BookingMissing = "TRAVELOKA_BOOKING_MISSING",
    /** The act came after the booking was cancelled, so nothing more is done with it. */
    BookingCancelled = "TRAVELOKA_BOOKING_CANCELLED",
    /** The hotel cannot take these days. */
    StayUnavailable = "TRAVELOKA_STAY_UNAVAILABLE",
}

/** How each Traveloka code travels. */
export const TRAVELOKA_ERROR_KINDS: Record<TravelokaErrorCode, ErrorKind> = {
    [TravelokaErrorCode.InputInvalid]: "invalid",
    [TravelokaErrorCode.ProfileMissing]: "invalid",
    [TravelokaErrorCode.BookingMissing]: "invalid",
    [TravelokaErrorCode.BookingCancelled]: "invalid",
    [TravelokaErrorCode.StayUnavailable]: "invalid",
}

/** The one error class of the Traveloka simulator. */
export class TravelokaError extends DomainError<TravelokaErrorCode> {}
