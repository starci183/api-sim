import type { ScenarioMoment, ScenarioStepAt } from "@modules/domain/scenarios"
import type { ExpediaBookBody, ExpediaMessageBody, ExpediaReservationBody } from "./expedia.schema"
import type { ExpediaState } from "./expedia.contracts"

/** The actions a story uses, each with its input. */
export interface ExpediaScenarioActions {
    /** A traveler books. */
    readonly book: ExpediaBookBody
    /** The traveler cancels. */
    readonly cancel: ExpediaReservationBody
    /** The traveler writes. */
    readonly message: ExpediaMessageBody
}

/** Expedia as a story may touch it. */
export interface ExpediaPlace {
    /** The vendor id. */
    readonly id: "expedia"
    /** The data of the shop's property. */
    readonly state: ExpediaState
    /** What can be done. */
    readonly actions: ExpediaScenarioActions
}

/** What a story knows of Expedia at one moment. */
export type ExpediaMoment = ScenarioMoment<ExpediaPlace["state"]>

/** One step of a story at Expedia. */
export type ExpediaStep = ScenarioStepAt<ExpediaPlace>
