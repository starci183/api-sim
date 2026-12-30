import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the KiotViet simulator. */
export enum KiotvietErrorCode {
    /** The body of an action is wrong, or names something that is not there; `message` says how. */
    InputInvalid = "KIOTVIET_INPUT_INVALID",
    /** There is no such branch. */
    BranchMissing = "KIOTVIET_BRANCH_MISSING",
    /** There is no such customer. */
    CustomerMissing = "KIOTVIET_CUSTOMER_MISSING",
    /** There is no such order. */
    OrderMissing = "KIOTVIET_ORDER_MISSING",
    /** There is no such invoice. */
    InvoiceMissing = "KIOTVIET_INVOICE_MISSING",
    /** There is no such product. */
    ProductMissing = "KIOTVIET_PRODUCT_MISSING",
    /** The store takes no orders. */
    OrdersOff = "KIOTVIET_ORDERS_OFF",
    /** The order was closed before this act, so it is left as it is. */
    OrderClosed = "KIOTVIET_ORDER_CLOSED",
}

/** How each KiotViet code travels. */
export const KIOTVIET_ERROR_KINDS: Record<KiotvietErrorCode, ErrorKind> = {
    [KiotvietErrorCode.InputInvalid]: "invalid",
    [KiotvietErrorCode.BranchMissing]: "invalid",
    [KiotvietErrorCode.CustomerMissing]: "invalid",
    [KiotvietErrorCode.OrderMissing]: "invalid",
    [KiotvietErrorCode.InvoiceMissing]: "invalid",
    [KiotvietErrorCode.ProductMissing]: "invalid",
    [KiotvietErrorCode.OrdersOff]: "invalid",
    [KiotvietErrorCode.OrderClosed]: "invalid",
}

/** The one error class of the KiotViet simulator. */
export class KiotvietError extends DomainError<KiotvietErrorCode> {}
