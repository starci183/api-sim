import type { SapoStore } from "./sapo.contracts"
import type { SapoCancelOrderBody, SapoOrderBody, SapoPosSaleBody, SapoWebOrderBody } from "./sapo.schema"

/** What a story does at Sapo, with what each deed takes. */
export interface SapoScenarioActions {
    /** An order on the web shop. */
    readonly "web-order": SapoWebOrderBody
    /** A sale at the counter, paid and handed over. */
    readonly "pos-sale": SapoPosSaleBody
    /** The money arrives. */
    readonly payment: SapoOrderBody
    /** An order is cancelled. */
    readonly cancel: SapoCancelOrderBody
    /** The money goes back. */
    readonly refund: SapoOrderBody
}

/** The Sapo store a story plays in. */
export interface SapoPlace {
    /** The vendor id. */
    readonly id: "sapo"
    /** The data of the store. */
    readonly state: SapoStore
    /** What can be done. */
    readonly actions: SapoScenarioActions
}
