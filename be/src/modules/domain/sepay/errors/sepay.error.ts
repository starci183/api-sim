import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the SePay simulator. */
export enum SepayErrorCode {
    /** The body of an action is wrong; `message` says how. */
    InputInvalid = "SEPAY_INPUT_INVALID",
}

/** How each SePay code travels. */
export const SEPAY_ERROR_KINDS: Record<SepayErrorCode, ErrorKind> = {
    [SepayErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the SePay simulator. */
export class SepayError extends DomainError<SepayErrorCode> {}
