import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the TikTok simulator. */
export enum TiktokErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TIKTOK_INPUT_INVALID",
}

/** How each TikTok code travels. */
export const TIKTOK_ERROR_KINDS: Record<TiktokErrorCode, ErrorKind> = {
    [TiktokErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the TikTok simulator. */
export class TiktokError extends DomainError<TiktokErrorCode> {}
