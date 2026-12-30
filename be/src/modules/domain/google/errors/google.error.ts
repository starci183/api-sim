import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Google simulator. */
export enum GoogleErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "GOOGLE_INPUT_INVALID",
    /** The permission page is no longer open. */
    PageClosed = "GOOGLE_PAGE_CLOSED",
    /** Nobody is chosen. */
    ProfileNotChosen = "GOOGLE_PROFILE_NOT_CHOSEN",
    /** The allowed scopes do not fit what the app asked. */
    ScopesRefused = "GOOGLE_SCOPES_REFUSED",
    /** There is no such event. */
    EventMissing = "GOOGLE_EVENT_MISSING",
    /** The times of the event do not fit. */
    TimeRefused = "GOOGLE_TIME_REFUSED",
    /** There is no such spreadsheet or tab. */
    SheetMissing = "GOOGLE_SHEET_MISSING",
    /** There is no such profile. */
    ProfileMissing = "GOOGLE_PROFILE_MISSING",
    /** There is no such file. */
    FileMissing = "GOOGLE_FILE_MISSING",
    /** There is no such calendar. */
    CalendarMissing = "GOOGLE_CALENDAR_MISSING",
    /** There is no such location. */
    LocationMissing = "GOOGLE_LOCATION_MISSING",
    /** The person has no review here. */
    ReviewMissing = "GOOGLE_REVIEW_MISSING",
    /** An app is connected, so the simulator does not answer in its place. */
    AppConnected = "GOOGLE_APP_CONNECTED",
}

/** How each Google code travels. */
export const GOOGLE_ERROR_KINDS: Record<GoogleErrorCode, ErrorKind> = {
    [GoogleErrorCode.InputInvalid]: "invalid",
    [GoogleErrorCode.PageClosed]: "invalid",
    [GoogleErrorCode.ProfileNotChosen]: "invalid",
    [GoogleErrorCode.ScopesRefused]: "invalid",
    [GoogleErrorCode.EventMissing]: "invalid",
    [GoogleErrorCode.TimeRefused]: "invalid",
    [GoogleErrorCode.SheetMissing]: "invalid",
    [GoogleErrorCode.ProfileMissing]: "invalid",
    [GoogleErrorCode.FileMissing]: "invalid",
    [GoogleErrorCode.CalendarMissing]: "invalid",
    [GoogleErrorCode.LocationMissing]: "invalid",
    [GoogleErrorCode.ReviewMissing]: "invalid",
    [GoogleErrorCode.AppConnected]: "invalid",
}

/** The one error class of the Google simulator. */
export class GoogleError extends DomainError<GoogleErrorCode> {}
