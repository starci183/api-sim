import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Every refusal the simulated Graph API answers with. */
export enum MetaErrorCode {
    /** The token ran out or was invalidated. */
    TokenExpired = "META_TOKEN_EXPIRED",
    /** No token, or one the simulator never gave. */
    TokenInvalid = "META_TOKEN_INVALID",
    /** The object does not exist or cannot be loaded. */
    MissingObject = "META_MISSING_OBJECT",
    /** A parameter is missing or wrong. */
    Parameter = "META_PARAMETER",
    /** The customer last wrote more than 24 hours ago. */
    OutsideWindow = "META_OUTSIDE_WINDOW",
    /** The customer blocked the Page. */
    Blocked = "META_BLOCKED",
    /** The token may not do this. */
    Permission = "META_PERMISSION",
    /** Too many calls of the app. */
    AppRate = "META_APP_RATE",
    /** Too many calls with the token of one Page. */
    PageRate = "META_PAGE_RATE",
    /** Too many messages of one Page. */
    CallRate = "META_CALL_RATE",
    /** The comment already has its one private reply. */
    AlreadyReplied = "META_ALREADY_REPLIED",
    /** The Instagram container is not ready to be published. */
    MediaNotReady = "META_MEDIA_NOT_READY",
    /** The body of a control action is wrong. */
    ActionInput = "META_ACTION_INPUT",
    /** There is no such Page. */
    PageMissing = "META_PAGE_MISSING",
    /** There is no such profile. */
    ProfileMissing = "META_PROFILE_MISSING",
    /** There is no such conversation. */
    ConversationMissing = "META_CONVERSATION_MISSING",
    /** There is no such published post. */
    PostMissing = "META_POST_MISSING",
    /** There is no such comment. */
    CommentMissing = "META_COMMENT_MISSING",
    /** The picture cannot be sent. */
    PictureRefused = "META_PICTURE_REFUSED",
    /** Nothing reaches this customer until the block is taken back. */
    CustomerBlockedPage = "META_CUSTOMER_BLOCKED_PAGE",
    /** The parent comment is on another post. */
    ParentElsewhere = "META_PARENT_ELSEWHERE",
    /** A Page cannot hide its own comment. */
    OwnCommentHidden = "META_OWN_COMMENT_HIDDEN",
    /** There is no such lead form. */
    LeadFormMissing = "META_LEAD_FORM_MISSING",
    /** The permission page is no longer open. */
    PageClosed = "META_PAGE_CLOSED",
    /** An app is connected, so the simulator does not answer in its place. */
    AppConnected = "META_APP_CONNECTED",
    /** The permission is given without a sample account. */
    AccountNotChosen = "META_ACCOUNT_NOT_CHOSEN",
}

/** How each code travels inside the engine; the wire shape is in `errors.policy`. */
export const META_ERROR_KINDS: Record<MetaErrorCode, ErrorKind> = {
    [MetaErrorCode.AccountNotChosen]: "invalid",
    [MetaErrorCode.TokenExpired]: "forbidden",
    [MetaErrorCode.TokenInvalid]: "forbidden",
    [MetaErrorCode.MissingObject]: "not-found",
    [MetaErrorCode.Parameter]: "invalid",
    [MetaErrorCode.OutsideWindow]: "forbidden",
    [MetaErrorCode.Blocked]: "forbidden",
    [MetaErrorCode.Permission]: "forbidden",
    [MetaErrorCode.AppRate]: "unavailable",
    [MetaErrorCode.PageRate]: "unavailable",
    [MetaErrorCode.CallRate]: "unavailable",
    [MetaErrorCode.AlreadyReplied]: "invalid",
    [MetaErrorCode.MediaNotReady]: "invalid",
    [MetaErrorCode.ActionInput]: "invalid",
    [MetaErrorCode.PageMissing]: "invalid",
    [MetaErrorCode.ProfileMissing]: "invalid",
    [MetaErrorCode.ConversationMissing]: "invalid",
    [MetaErrorCode.PostMissing]: "invalid",
    [MetaErrorCode.CommentMissing]: "invalid",
    [MetaErrorCode.PictureRefused]: "invalid",
    [MetaErrorCode.CustomerBlockedPage]: "invalid",
    [MetaErrorCode.ParentElsewhere]: "invalid",
    [MetaErrorCode.OwnCommentHidden]: "invalid",
    [MetaErrorCode.LeadFormMissing]: "invalid",
    [MetaErrorCode.PageClosed]: "invalid",
    [MetaErrorCode.AppConnected]: "invalid",
}

/** A refusal of the simulated Graph API or of a control action; `params.detail` names what was wrong. */
export class MetaError extends DomainError<MetaErrorCode> {}
