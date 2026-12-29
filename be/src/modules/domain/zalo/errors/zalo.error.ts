import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Zalo simulator. */
export enum ZaloErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "ZALO_INPUT_INVALID",
}

/** How each Zalo code travels. */
export const ZALO_ERROR_KINDS: Record<ZaloErrorCode, ErrorKind> = {
    [ZaloErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Zalo simulator. */
export class ZaloError extends DomainError<ZaloErrorCode> {}
