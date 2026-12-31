import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the simulation capability. */
export enum SimulationErrorCode {
    /** The body or a parameter of a control call is wrong; `message` says how. */
    InputInvalid = "SIMULATION_INPUT_INVALID",
    /** Two vendors share an id or a port. */
    VendorClash = "SIMULATION_VENDOR_CLASH",
    /** No such vendor, profile, delivery or action; `message` names it. */
    NotFound = "SIMULATION_NOT_FOUND",
    /** A control call from another site or with a foreign Host, or a tool an access key may not use. */
    Forbidden = "SIMULATION_FORBIDDEN",
    /** A vendor port is not listening. */
    NotReady = "SIMULATION_NOT_READY",
}

/** How each simulation code travels. */
export const SIMULATION_ERROR_KINDS: Record<SimulationErrorCode, ErrorKind> = {
    [SimulationErrorCode.InputInvalid]: "invalid",
    [SimulationErrorCode.VendorClash]: "internal",
    [SimulationErrorCode.NotFound]: "not-found",
    [SimulationErrorCode.Forbidden]: "forbidden",
    [SimulationErrorCode.NotReady]: "unavailable",
}

/** The one error class of the simulation capability. */
export class SimulationError extends DomainError<SimulationErrorCode> {}
