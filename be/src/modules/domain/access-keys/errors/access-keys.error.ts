import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the access-keys capability. */
export enum AccessKeysErrorCode {
    /** The name is empty or longer than 60 characters. */
    NameInvalid = "ACCESS_KEYS_NAME_INVALID",
    /** The account already holds ten live keys. */
    LimitReached = "ACCESS_KEYS_LIMIT_REACHED",
    /** Another key of the account was made at the same moment. */
    Busy = "ACCESS_KEYS_BUSY",
    /** The account has no key with this id. */
    NotFound = "ACCESS_KEYS_NOT_FOUND",
}

/** How each access-keys code travels. */
export const ACCESS_KEYS_ERROR_KINDS: Record<AccessKeysErrorCode, ErrorKind> = {
    [AccessKeysErrorCode.NameInvalid]: "invalid",
    [AccessKeysErrorCode.LimitReached]: "conflict",
    [AccessKeysErrorCode.Busy]: "conflict",
    [AccessKeysErrorCode.NotFound]: "not-found",
}

/** The one error class of the access-keys capability. */
export class AccessKeysError extends DomainError<AccessKeysErrorCode> {}
