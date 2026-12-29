import type { TripCancelBody, TripChangeBody, TripBookBody, TripMessageBody, TripRepeatBody } from "./trip.schema"
import type { TripState } from "./trip.contracts"

/** The actions a story uses, each with its input. */
export interface TripScenarioActions {
    /** A traveller books. */
    readonly book: TripBookBody
    /** A traveller changes a booking. */
    readonly change: TripChangeBody
    /** A traveller cancels a booking. */
    readonly cancel: TripCancelBody
    /** Trip.com sends a booking again. */
    readonly repeat: TripRepeatBody
    /** A traveller writes to the hotel. */
    readonly messages: TripMessageBody
}

/** Trip.com as a story may touch it. */
export interface TripPlace {
    /** The vendor id. */
    readonly id: "trip"
    /** The data of the hotel. */
    readonly state: TripState
    /** What can be done. */
    readonly actions: TripScenarioActions
}
