import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Telegram simulator. */
export enum TelegramErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TELEGRAM_INPUT_INVALID",
    /** A method of the Bot API is refused; `status` and `message` are what the bot reads, `retryAfter` the seconds to wait. */
    CallRefused = "TELEGRAM_CALL_REFUSED",
    /** There is no such profile. */
    ProfileMissing = "TELEGRAM_PROFILE_MISSING",
    /** There is no such button. */
    ButtonMissing = "TELEGRAM_BUTTON_MISSING",
    /** The button tells the bot nothing. */
    ButtonSilent = "TELEGRAM_BUTTON_SILENT",
    /** The bot is not in the chat. */
    BotAway = "TELEGRAM_BOT_AWAY",
    /** There is no such group. */
    GroupMissing = "TELEGRAM_GROUP_MISSING",
    /** The person has not opened the bot. */
    NotStarted = "TELEGRAM_NOT_STARTED",
    /** There is no bot. */
    BotMissing = "TELEGRAM_BOT_MISSING",
    /** An app is connected, so the simulator does not answer in its place. */
    AppConnected = "TELEGRAM_APP_CONNECTED",
    /** There is no such chat. */
    ChatMissing = "TELEGRAM_CHAT_MISSING",
    /** The private chat is another person's. */
    ChatOfAnother = "TELEGRAM_CHAT_OF_ANOTHER",
    /** The person blocks the bot. */
    BotBlocked = "TELEGRAM_BOT_BLOCKED",
    /** The picture cannot be sent. */
    PictureRefused = "TELEGRAM_PICTURE_REFUSED",
    /** There is neither text nor picture. */
    TextMissing = "TELEGRAM_TEXT_MISSING",
    /** The message is over what Telegram takes in one piece. */
    TextTooLong = "TELEGRAM_TEXT_TOO_LONG",
    /** The message to answer is not in the chat. */
    ReplyElsewhere = "TELEGRAM_REPLY_ELSEWHERE",
}

/** How each Telegram code travels. */
export const TELEGRAM_ERROR_KINDS: Record<TelegramErrorCode, ErrorKind> = {
    [TelegramErrorCode.InputInvalid]: "invalid",
    [TelegramErrorCode.CallRefused]: "invalid",
    [TelegramErrorCode.ProfileMissing]: "invalid",
    [TelegramErrorCode.ButtonMissing]: "invalid",
    [TelegramErrorCode.ButtonSilent]: "invalid",
    [TelegramErrorCode.BotAway]: "invalid",
    [TelegramErrorCode.GroupMissing]: "invalid",
    [TelegramErrorCode.NotStarted]: "invalid",
    [TelegramErrorCode.BotMissing]: "invalid",
    [TelegramErrorCode.AppConnected]: "invalid",
    [TelegramErrorCode.ChatMissing]: "invalid",
    [TelegramErrorCode.ChatOfAnother]: "invalid",
    [TelegramErrorCode.BotBlocked]: "invalid",
    [TelegramErrorCode.PictureRefused]: "invalid",
    [TelegramErrorCode.TextMissing]: "invalid",
    [TelegramErrorCode.TextTooLong]: "invalid",
    [TelegramErrorCode.ReplyElsewhere]: "invalid",
}

/** The one error class of the Telegram simulator. */
export class TelegramError extends DomainError<TelegramErrorCode> {}
