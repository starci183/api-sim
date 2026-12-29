import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Trip.com simulator. */
export enum TripErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TRIP_INPUT_INVALID",
}

/** How each Trip.com code travels. */
export const TRIP_ERROR_KINDS: Record<TripErrorCode, ErrorKind> = {
    [TripErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Trip.com simulator. */
export class TripError extends DomainError<TripErrorCode> {}
