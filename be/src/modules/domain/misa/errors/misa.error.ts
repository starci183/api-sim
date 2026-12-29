import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the MISA AMIS simulator. */
export enum MisaErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "MISA_INPUT_INVALID",
}

/** How each MISA code travels. */
export const MISA_ERROR_KINDS: Record<MisaErrorCode, ErrorKind> = {
    [MisaErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the MISA AMIS simulator. */
export class MisaError extends DomainError<MisaErrorCode> {}
