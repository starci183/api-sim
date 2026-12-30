import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the KiotViet simulator. */
export enum KiotvietErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "KIOTVIET_INPUT_INVALID",
}

/** How each KiotViet code travels. */
export const KIOTVIET_ERROR_KINDS: Record<KiotvietErrorCode, ErrorKind> = {
    [KiotvietErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the KiotViet simulator. */
export class KiotvietError extends DomainError<KiotvietErrorCode> {}
