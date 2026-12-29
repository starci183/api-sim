import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Haravan simulator. */
export enum HaravanErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "HARAVAN_INPUT_INVALID",
}

/** How each Haravan code travels. */
export const HARAVAN_ERROR_KINDS: Record<HaravanErrorCode, ErrorKind> = {
    [HaravanErrorCode.InputInvalid]: "invalid",
}

/** The one error class of the Haravan simulator. */
export class HaravanError extends DomainError<HaravanErrorCode> {}
