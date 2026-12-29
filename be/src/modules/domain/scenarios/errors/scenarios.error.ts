import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the scenarios capability. */
export enum ScenariosErrorCode {
    /** There is no such story, run or person. */
    NotFound = "SCENARIOS_NOT_FOUND",
    /** Another story is playing at this shop. */
    Busy = "SCENARIOS_BUSY",
}

/** How each scenarios code travels. */
export const SCENARIOS_ERROR_KINDS: Record<ScenariosErrorCode, ErrorKind> = {
    [ScenariosErrorCode.NotFound]: "not-found",
    [ScenariosErrorCode.Busy]: "conflict",
}

/** The one error class of the scenarios capability. */
export class ScenariosError extends DomainError<ScenariosErrorCode> {}
