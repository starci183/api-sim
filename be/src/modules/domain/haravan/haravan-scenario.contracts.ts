import type { HaravanStore } from "./haravan.contracts"
import type { HaravanCancelOrderBody, HaravanOrderBody, HaravanWebOrderBody } from "./haravan.schema"

/** The actions a story uses, each with its input. */
export interface HaravanScenarioActions {
    /** A customer orders on the web shop. */
    readonly "web-order": HaravanWebOrderBody
    /** The money of an order arrives. */
    readonly payment: HaravanOrderBody
    /** Staff cancel an order. */
    readonly cancel: HaravanCancelOrderBody
    /** Staff give the money back. */
    readonly refund: HaravanOrderBody
}

/** Haravan as a story may touch it. */
export interface HaravanPlace {
    /** The vendor id. */
    readonly id: "haravan"
    /** The data of the shop. */
    readonly state: HaravanStore
    /** What can be done. */
    readonly actions: HaravanScenarioActions
}
