import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Expedia simulator. */
export enum ExpediaErrorCode {
    /** The body of an action or an argument of an operation is wrong; `message` says how. */
    InputInvalid = "EXPEDIA_INPUT_INVALID",
    /** The named thing does not exist or is not of this property. */
    Missing = "EXPEDIA_MISSING",
    /** The thing stands so that this act is not allowed. */
    NotAllowed = "EXPEDIA_NOT_ALLOWED",
}

/** How each Expedia code travels. */
export const EXPEDIA_ERROR_KINDS: Record<ExpediaErrorCode, ErrorKind> = {
    [ExpediaErrorCode.InputInvalid]: "invalid",
    [ExpediaErrorCode.Missing]: "invalid",
    [ExpediaErrorCode.NotAllowed]: "invalid",
}

/** The one error class of the Expedia simulator. */
export class ExpediaError extends DomainError<ExpediaErrorCode> {}
