import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Zalo simulator. */
export enum ZaloErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "ZALO_INPUT_INVALID",
    /** The permission page is no longer open. */
    PageClosed = "ZALO_PAGE_CLOSED",
    /** There is no such template message. */
    TemplateMissing = "ZALO_TEMPLATE_MISSING",
    /** There is no such profile. */
    ProfileMissing = "ZALO_PROFILE_MISSING",
    /** The picture cannot be sent. */
    PictureRefused = "ZALO_PICTURE_REFUSED",
    /** A text message has no text. */
    TextMissing = "ZALO_TEXT_MISSING",
    /** The customer has no such button. */
    ButtonMissing = "ZALO_BUTTON_MISSING",
    /** The button reports nothing to Zalo. */
    ButtonSilent = "ZALO_BUTTON_SILENT",
    /** The customer has no such card. */
    CardMissing = "ZALO_CARD_MISSING",
    /** The card has its answer. */
    CardAnswered = "ZALO_CARD_ANSWERED",
    /** An app is connected, so the simulator does not answer in its place. */
    AppConnected = "ZALO_APP_CONNECTED",
    /** The simulator has no such sticker. */
    StickerUnknown = "ZALO_STICKER_UNKNOWN",
}

/** How each Zalo code travels. */
export const ZALO_ERROR_KINDS: Record<ZaloErrorCode, ErrorKind> = {
    [ZaloErrorCode.StickerUnknown]: "invalid",
    [ZaloErrorCode.InputInvalid]: "invalid",
    [ZaloErrorCode.PageClosed]: "invalid",
    [ZaloErrorCode.TemplateMissing]: "invalid",
    [ZaloErrorCode.ProfileMissing]: "invalid",
    [ZaloErrorCode.PictureRefused]: "invalid",
    [ZaloErrorCode.TextMissing]: "invalid",
    [ZaloErrorCode.ButtonMissing]: "invalid",
    [ZaloErrorCode.ButtonSilent]: "invalid",
    [ZaloErrorCode.CardMissing]: "invalid",
    [ZaloErrorCode.CardAnswered]: "invalid",
    [ZaloErrorCode.AppConnected]: "invalid",
}

/** The one error class of the Zalo simulator. */
export class ZaloError extends DomainError<ZaloErrorCode> {}
