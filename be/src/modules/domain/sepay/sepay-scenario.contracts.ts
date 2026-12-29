import type { SepayState } from "./sepay.contracts"
import type { SepayTransferBody } from "./sepay.schema"

/** The actions a story uses, each with its input. */
export interface SepayScenarioActions {
    /** A customer transfers money. */
    readonly transfers: SepayTransferBody
}

/** SePay as a story may touch it. */
export interface SepayPlace {
    /** The vendor id. */
    readonly id: "sepay"
    /** The accounts of the shop and their transfers. */
    readonly state: SepayState
    /** What can be done. */
    readonly actions: SepayScenarioActions
}
