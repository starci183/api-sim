import { DomainError } from "../domain.error"
import type { ErrorKind } from "../errors.contracts"

/** Codes of the errors capability: the answer it gives for a failure no capability declared. */
export enum ErrorsErrorCode {
    /** A failure no capability declared; the transport masks its details. */
    Internal = "ERRORS_INTERNAL",
    /** The request body is larger than the door accepts; `limit` in the params is that size in bytes. */
    BodyTooLarge = "ERRORS_BODY_TOO_LARGE",
    /** No door answers this method and path. */
    DoorMissing = "ERRORS_DOOR_MISSING",
    /** The request cannot be read: a broken body, address or content type. */
    RequestUnreadable = "ERRORS_REQUEST_UNREADABLE",
}

/** How each errors code travels. */
export const ERRORS_ERROR_KINDS: Record<ErrorsErrorCode, ErrorKind> = {
    [ErrorsErrorCode.Internal]: "internal",
    [ErrorsErrorCode.BodyTooLarge]: "invalid",
    [ErrorsErrorCode.DoorMissing]: "not-found",
    [ErrorsErrorCode.RequestUnreadable]: "invalid",
}

/** The one error class of the errors capability. */
export class ErrorsError extends DomainError<ErrorsErrorCode> {}
