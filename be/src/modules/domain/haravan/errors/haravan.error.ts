import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the Haravan simulator. */
export enum HaravanErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "HARAVAN_INPUT_INVALID",
    /** There is no such profile. */
    ProfileMissing = "HARAVAN_PROFILE_MISSING",
    /** There is no variant with this id. */
    VariantMissing = "HARAVAN_VARIANT_MISSING",
    /** There is no order with this id. */
    OrderMissing = "HARAVAN_ORDER_MISSING",
    /** The act came after the order was closed for good, so nothing more is done with it. */
    OrderCancelled = "HARAVAN_ORDER_CANCELLED",
    /** Not enough of it is left. */
    StockShort = "HARAVAN_STOCK_SHORT",
    /** There is no paid order with this id. */
    PaidOrderMissing = "HARAVAN_PAID_ORDER_MISSING",
    /** This permission page is no longer open. */
    PageClosed = "HARAVAN_PAGE_CLOSED",
}

/** How each Haravan code travels. */
export const HARAVAN_ERROR_KINDS: Record<HaravanErrorCode, ErrorKind> = {
    [HaravanErrorCode.InputInvalid]: "invalid",
    [HaravanErrorCode.ProfileMissing]: "invalid",
    [HaravanErrorCode.VariantMissing]: "invalid",
    [HaravanErrorCode.OrderMissing]: "invalid",
    [HaravanErrorCode.OrderCancelled]: "invalid",
    [HaravanErrorCode.StockShort]: "invalid",
    [HaravanErrorCode.PaidOrderMissing]: "invalid",
    [HaravanErrorCode.PageClosed]: "invalid",
}

/** The one error class of the Haravan simulator. */
export class HaravanError extends DomainError<HaravanErrorCode> {}
