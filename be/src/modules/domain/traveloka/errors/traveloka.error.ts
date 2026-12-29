import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Traveloka simulator. */
export enum TravelokaErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TRAVELOKA_INPUT_INVALID",
}

/** How each Traveloka code travels. */
export const TRAVELOKA_ERROR_KINDS: Record<TravelokaErrorCode, ErrorKind> = {
    [TravelokaErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Traveloka simulator. */
export class TravelokaError extends DomainError<TravelokaErrorCode> {}
