import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Google simulator. */
export enum GoogleErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "GOOGLE_INPUT_INVALID",
}

/** How each Google code travels. */
export const GOOGLE_ERROR_KINDS: Record<GoogleErrorCode, ErrorKind> = {
    [GoogleErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Google simulator. */
export class GoogleError extends DomainError<GoogleErrorCode> {}
