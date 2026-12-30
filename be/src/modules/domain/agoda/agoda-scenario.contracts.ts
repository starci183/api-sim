import type { AgodaBookBody, AgodaBookingBody, AgodaMessageBody } from "./agoda.schema"
import type { AgodaState } from "./agoda.contracts"

/** The actions a story uses, each with its input. */
export interface AgodaScenarioActions {
    /** A guest books. */
    readonly book: AgodaBookBody
    /** The guest cancels. */
    readonly cancel: AgodaBookingBody
    /** The guest writes. */
    readonly messages: AgodaMessageBody
}

/** Agoda as a story may touch it. */
export interface AgodaPlace {
    /** The vendor id. */
    readonly id: "agoda"
    /** The data of the shop's hotel. */
    readonly state: AgodaState
    /** What can be done. */
    readonly actions: AgodaScenarioActions
}
