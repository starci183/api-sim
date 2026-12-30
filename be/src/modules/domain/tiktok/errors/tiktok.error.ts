import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the TikTok simulator. */
export enum TiktokErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "TIKTOK_INPUT_INVALID",
    /** The permission page is no longer open. */
    PageClosed = "TIKTOK_PAGE_CLOSED",
    /** Nobody is chosen. */
    ProfileNotChosen = "TIKTOK_PROFILE_NOT_CHOSEN",
    /** The allowed scopes do not fit what the app asked. */
    ScopesRefused = "TIKTOK_SCOPES_REFUSED",
    /** No publish is waiting. */
    PublishMissing = "TIKTOK_PUBLISH_MISSING",
    /** The file is not wholly uploaded. */
    UploadUnfinished = "TIKTOK_UPLOAD_UNFINISHED",
    /** The person has not connected. */
    NotConnected = "TIKTOK_NOT_CONNECTED",
    /** An app is connected, so the simulator does not post in its place. */
    AppConnected = "TIKTOK_APP_CONNECTED",
    /** A publish cannot fail for this reason. */
    FailReasonUnknown = "TIKTOK_FAIL_REASON_UNKNOWN",
}

/** How each TikTok code travels. */
export const TIKTOK_ERROR_KINDS: Record<TiktokErrorCode, ErrorKind> = {
    [TiktokErrorCode.FailReasonUnknown]: "invalid",
    [TiktokErrorCode.InputInvalid]: "invalid",
    [TiktokErrorCode.PageClosed]: "invalid",
    [TiktokErrorCode.ProfileNotChosen]: "invalid",
    [TiktokErrorCode.ScopesRefused]: "invalid",
    [TiktokErrorCode.PublishMissing]: "invalid",
    [TiktokErrorCode.UploadUnfinished]: "invalid",
    [TiktokErrorCode.NotConnected]: "invalid",
    [TiktokErrorCode.AppConnected]: "invalid",
}

/** The one error class of the TikTok simulator. */
export class TiktokError extends DomainError<TiktokErrorCode> {}
