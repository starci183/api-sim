import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the sign-up access capability. */
export enum SignupAccessErrorCode {
    /** Sign-up is closed, or the address is not on the list of those who may sign up. */
    Closed = "SIGNUP_ACCESS_CLOSED",
}

/** How each sign-up access code travels. */
export const SIGNUP_ACCESS_ERROR_KINDS: Record<SignupAccessErrorCode, ErrorKind> = {
    [SignupAccessErrorCode.Closed]: "forbidden",
}

/** The one error class of the sign-up access capability. */
export class SignupAccessError extends DomainError<SignupAccessErrorCode> {}
