import type { KiotVietStore } from "./kiotviet.contracts"
import type {
    KiotVietAddCustomer,
    KiotVietCancelInvoice,
    KiotVietCompleteOrder,
    KiotVietEditCustomer,
    KiotVietReceiveStock,
    KiotVietSell,
    KiotVietTakeOrder,
} from "./kiotviet.schema"

/** Anything a step can point at by its id. */
export interface KiotVietNumbered {
    /** Its id. */
    readonly id: string
}

/** What tells whether an app is connected: the store, with the addresses registered in it. */
export interface KiotVietConnection {
    /** The store. */
    readonly state: KiotVietStore
}

/** The actions a story uses, each with its input. */
export interface KiotVietScenarioActions {
    /** The cashier sells. */
    readonly sell: KiotVietSell
    /** The cashier cancels an invoice. */
    readonly "cancel-invoice": KiotVietCancelInvoice
    /** The staff takes an order. */
    readonly "take-order": KiotVietTakeOrder
    /** The customer takes the order. */
    readonly "complete-order": KiotVietCompleteOrder
    /** The staff adds a customer. */
    readonly "add-customer": KiotVietAddCustomer
    /** The staff changes a customer. */
    readonly "edit-customer": KiotVietEditCustomer
    /** Goods arrive. */
    readonly "receive-stock": KiotVietReceiveStock
}

/** KiotViet as a story may touch it. */
export interface KiotVietPlace {
    /** The vendor id. */
    readonly id: "kiotviet"
    /** The store. */
    readonly state: KiotVietStore
    /** What can be done. */
    readonly actions: KiotVietScenarioActions
}
