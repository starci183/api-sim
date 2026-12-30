import type { MisaStore } from "./misa.contracts"
import type { MisaBookBody, MisaFailBody, MisaNextBody } from "./misa.schema"

/** The actions a story uses, each with its input. */
export interface MisaScenarioActions {
    /** The accountant books a request the app sent. */
    readonly book: MisaBookBody
    /** The accountant refuses it, with a reason. */
    readonly "fail-booking": MisaFailBody
    /** What happens to the next request the app sends. */
    readonly "next-processing": MisaNextBody
}

/** MISA AMIS as a story may touch it. */
export interface MisaPlace {
    /** The vendor id. */
    readonly id: "misa"
    /** The books, the requests and the callbacks of the shop. */
    readonly state: MisaStore
    /** What can be done. */
    readonly actions: MisaScenarioActions
}
