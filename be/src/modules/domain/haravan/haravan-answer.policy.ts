import type { SimulationResponse } from "@modules/platform/simulation-vendor"

/** A refusal in Haravan's shape, `{"errors":{"base":[…]}}`. */
export const haravanError = (status: number, message: string): SimulationResponse => ({
    status,
    json: { errors: { base: [message] } },
})

/** The answer for a token that is missing, unknown or over. */
export const haravanUnauthorized = (): SimulationResponse => haravanError(401, "Access token is invalid or missing")

/** The answer of an unknown path or record. */
export const haravanNotFound = (): SimulationResponse => haravanError(404, "Not Found")

/** The answer of a body or parameter the call cannot use. */
export const haravanUnprocessable = (message: string): SimulationResponse => haravanError(422, message)

/** The 500; guess: the real body is not documented. */
export const haravanServerError = (): SimulationResponse => haravanError(500, "Internal Server Error")
