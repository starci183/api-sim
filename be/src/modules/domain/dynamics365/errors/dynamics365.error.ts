import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Dynamics 365 simulator. */
export enum Dynamics365ErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "DYNAMICS365_INPUT_INVALID",
    /** A Web API call that is refused; `status`, `code` and `message` are what Dataverse answers. */
    Refused = "DYNAMICS365_CALL_REFUSED",
}

/** How each Dynamics 365 code travels. */
export const DYNAMICS365_ERROR_KINDS: Record<Dynamics365ErrorCode, ErrorKind> = {
    [Dynamics365ErrorCode.InputInvalid]: "invalid",
    [Dynamics365ErrorCode.Refused]: "invalid",
}

/** The one error class of the Dynamics 365 simulator. */
export class Dynamics365Error extends DomainError<Dynamics365ErrorCode> {}
