import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Dynamics 365 simulator. */
export enum Dynamics365ErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "DYNAMICS365_INPUT_INVALID",
    /** A Web API call that is refused; `status`, `code` and `message` are what Dataverse answers. */
    Refused = "DYNAMICS365_CALL_REFUSED",
    /** There is no such record. */
    RecordMissing = "DYNAMICS365_RECORD_MISSING",
    /** There is no such profile. */
    ProfileMissing = "DYNAMICS365_PROFILE_MISSING",
    /** The lead was closed before this act, so it is left as it is. */
    LeadClosed = "DYNAMICS365_LEAD_CLOSED",
    /** A new contact has no last name. */
    LastNameMissing = "DYNAMICS365_LAST_NAME_MISSING",
    /** A new account has no name. */
    NameMissing = "DYNAMICS365_NAME_MISSING",
    /** The opportunity was closed before this act, so it is left as it is. */
    OpportunityClosed = "DYNAMICS365_OPPORTUNITY_CLOSED",
    /** Nothing to change was given. */
    NothingChanged = "DYNAMICS365_NOTHING_CHANGED",
}

/** How each Dynamics 365 code travels. */
export const DYNAMICS365_ERROR_KINDS: Record<Dynamics365ErrorCode, ErrorKind> = {
    [Dynamics365ErrorCode.InputInvalid]: "invalid",
    [Dynamics365ErrorCode.Refused]: "invalid",
    [Dynamics365ErrorCode.RecordMissing]: "invalid",
    [Dynamics365ErrorCode.ProfileMissing]: "invalid",
    [Dynamics365ErrorCode.LeadClosed]: "invalid",
    [Dynamics365ErrorCode.LastNameMissing]: "invalid",
    [Dynamics365ErrorCode.NameMissing]: "invalid",
    [Dynamics365ErrorCode.OpportunityClosed]: "invalid",
    [Dynamics365ErrorCode.NothingChanged]: "invalid",
}

/** The one error class of the Dynamics 365 simulator. */
export class Dynamics365Error extends DomainError<Dynamics365ErrorCode> {}
