import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Sapo simulator. */
export enum SapoErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "SAPO_INPUT_INVALID",
}

/** How each Sapo code travels. */
export const SAPO_ERROR_KINDS: Record<SapoErrorCode, ErrorKind> = {
    [SapoErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Sapo simulator. */
export class SapoError extends DomainError<SapoErrorCode> {}
