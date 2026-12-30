import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Sapo simulator. */
export enum SapoErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "SAPO_INPUT_INVALID",
    /** There is no such profile. */
    ProfileMissing = "SAPO_PROFILE_MISSING",
    /** There is no variant with this id. */
    VariantMissing = "SAPO_VARIANT_MISSING",
    /** There is no order with this id. */
    OrderMissing = "SAPO_ORDER_MISSING",
    /** The act came after the order was closed for good, so nothing more is done with it. */
    OrderCancelled = "SAPO_ORDER_CANCELLED",
    /** Not enough of it is left. */
    StockShort = "SAPO_STOCK_SHORT",
    /** There is no paid order with this id. */
    PaidOrderMissing = "SAPO_PAID_ORDER_MISSING",
    /** This permission page is no longer open. */
    PageClosed = "SAPO_PAGE_CLOSED",
}

/** How each Sapo code travels. */
export const SAPO_ERROR_KINDS: Record<SapoErrorCode, ErrorKind> = {
    [SapoErrorCode.InputInvalid]: "invalid",
    [SapoErrorCode.ProfileMissing]: "invalid",
    [SapoErrorCode.VariantMissing]: "invalid",
    [SapoErrorCode.OrderMissing]: "invalid",
    [SapoErrorCode.OrderCancelled]: "invalid",
    [SapoErrorCode.StockShort]: "invalid",
    [SapoErrorCode.PaidOrderMissing]: "invalid",
    [SapoErrorCode.PageClosed]: "invalid",
}

/** The one error class of the Sapo simulator. */
export class SapoError extends DomainError<SapoErrorCode> {}
