import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"

/** The answer of a GraphQL request that did not run, with the documented error shape. */
export const expediaErrors = (status: number, code: string, message: string): SimulationResponse => ({
    status,
    json: { errors: [{ message, extensions: { code } }] },
})

/** A 500. */
export const expediaServerError = (_request: SimulationRequest): SimulationResponse =>
    expediaErrors(500, "INTERNAL_SERVER_ERROR", "An unexpected error has occurred.")

/** A token that is missing, wrong or expired: 401 without a body. */
export const expediaExpired = (_request: SimulationRequest): SimulationResponse => ({ status: 401 })

/** A path that is not simulated. */
export const expediaNotFound = (_request: SimulationRequest): SimulationResponse =>
    expediaErrors(404, "NOT_FOUND", "Not Found")
