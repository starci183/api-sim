import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Telegram simulator. */
export enum TelegramErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TELEGRAM_INPUT_INVALID",
    /** A method of the Bot API is refused; `status` and `message` are what the bot reads, `retryAfter` the seconds to wait. */
    CallRefused = "TELEGRAM_CALL_REFUSED",
}

/** How each Telegram code travels. */
export const TELEGRAM_ERROR_KINDS: Record<TelegramErrorCode, ErrorKind> = {
    [TelegramErrorCode.InputInvalid]: "invalid",
    [TelegramErrorCode.CallRefused]: "invalid",
}

/** The one error class of the Telegram simulator. */
export class TelegramError extends DomainError<TelegramErrorCode> {}
