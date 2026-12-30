import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the SePay simulator. */
export enum SepayErrorCode {
    /** The body of an action is wrong; `message` says how. */
    InputInvalid = "SEPAY_INPUT_INVALID",
    /** There is no such bank account. */
    AccountMissing = "SEPAY_ACCOUNT_MISSING",
    /** The account does not hold that much. */
    MoneyShort = "SEPAY_MONEY_SHORT",
}

/** How each SePay code travels. */
export const SEPAY_ERROR_KINDS: Record<SepayErrorCode, ErrorKind> = {
    [SepayErrorCode.InputInvalid]: "invalid",
    [SepayErrorCode.AccountMissing]: "invalid",
    [SepayErrorCode.MoneyShort]: "invalid",
}

/** The one error class of the SePay simulator. */
export class SepayError extends DomainError<SepayErrorCode> {}
