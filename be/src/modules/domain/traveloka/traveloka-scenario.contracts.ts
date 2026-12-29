import type { TravelokaBookingBody, TravelokaChangeBody, TravelokaLookBody } from "./traveloka.schema"
import type { TravelokaState } from "./traveloka.contracts"

/** The actions a story uses, each with its input. */
export interface TravelokaScenarioActions {
    /** A traveller books. */
    readonly book: TravelokaLookBody
    /** A traveller changes a booking. */
    readonly change: TravelokaChangeBody
    /** A traveller cancels a booking. */
    readonly cancel: TravelokaBookingBody
    /** A traveller looks at a room. */
    readonly "check-availability": TravelokaLookBody
}

/** Traveloka as a story may touch it. */
export interface TravelokaPlace {
    /** The vendor id. */
    readonly id: "traveloka"
    /** The data of the hotel. */
    readonly state: TravelokaState
    /** What can be done. */
    readonly actions: TravelokaScenarioActions
}
