import type { DynamicsState } from "./dynamics365.contracts"
import type {
    DynamicsCloseBody,
    DynamicsContactBody,
    DynamicsDealBody,
    DynamicsLeadStatusBody,
    DynamicsQualifyBody,
    DynamicsWebLeadBody,
} from "./dynamics365.schema"

/** The actions a story uses, each with its input. */
export interface DynamicsScenarioActions {
    /** A person fills in the web form. */
    readonly "web-lead": DynamicsWebLeadBody
    /** The seller marks a lead. */
    readonly "lead-status": DynamicsLeadStatusBody
    /** The seller qualifies a lead. */
    readonly qualify: DynamicsQualifyBody
    /** The seller changes a contact. */
    readonly contact: DynamicsContactBody
    /** The seller moves an opportunity. */
    readonly deal: DynamicsDealBody
    /** The seller wins or loses it. */
    readonly close: DynamicsCloseBody
}

/** Dynamics 365 as a story may touch it. */
export interface DynamicsPlace {
    /** The vendor id. */
    readonly id: "dynamics365"
    /** The data of the shop's environment. */
    readonly state: DynamicsState
    /** What can be done. */
    readonly actions: DynamicsScenarioActions
}
