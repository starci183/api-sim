import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Agoda simulator. */
export enum AgodaErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "AGODA_INPUT_INVALID",
}

/** How each Agoda code travels. */
export const AGODA_ERROR_KINDS: Record<AgodaErrorCode, ErrorKind> = {
    [AgodaErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Agoda simulator. */
export class AgodaError extends DomainError<AgodaErrorCode> {}
