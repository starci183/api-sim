import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"

/** The refusal of a wrong body or parameter: the control API answers 400 with this plain sentence. */
export const simulationInputError = (message: string): SimulationError =>
    new SimulationError({ code: SimulationErrorCode.InputInvalid, params: { message } })
