import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the MISA AMIS simulator. */
export enum MisaErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "MISA_INPUT_INVALID",
    /** There is no such request. */
    RequestMissing = "MISA_REQUEST_MISSING",
    /** There is no such entry in the books. */
    EntryMissing = "MISA_ENTRY_MISSING",
    /** A voucher stands on the request, which keeps it from being changed. */
    RequestBooked = "MISA_REQUEST_BOOKED",
    /** The request has no voucher. */
    VoucherMissing = "MISA_VOUCHER_MISSING",
}

/** How each MISA code travels. */
export const MISA_ERROR_KINDS: Record<MisaErrorCode, ErrorKind> = {
    [MisaErrorCode.InputInvalid]: "invalid",
    [MisaErrorCode.RequestMissing]: "invalid",
    [MisaErrorCode.EntryMissing]: "invalid",
    [MisaErrorCode.RequestBooked]: "invalid",
    [MisaErrorCode.VoucherMissing]: "invalid",
}

/** The one error class of the MISA AMIS simulator. */
export class MisaError extends DomainError<MisaErrorCode> {}
