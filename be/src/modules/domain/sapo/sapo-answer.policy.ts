import type { SimulationResponse } from "@modules/platform/simulation-vendor"

/** A refusal of a credential, a path or a scope; the real body is not documented, this shape is a guess. */
export const sapoError = (status: number, message: string): SimulationResponse => ({
    status,
    json: { errors: message },
})

/** The answer for a key or token that is missing or unknown. */
export const sapoUnauthorized = (): SimulationResponse => sapoError(401, "Invalid API key or access token")

/** The answer of an unknown path or record. */
export const sapoNotFound = (): SimulationResponse => sapoError(404, "Not Found")

/** The 422 keyed by field name, as the webhook and customer pages show it. */
export const sapoInvalid = (field: string, message: string): SimulationResponse => ({
    status: 422,
    json: { errors: { [field]: [message] } },
})

/** The 500; guess: the real body is not documented. */
export const sapoServerError = (): SimulationResponse => sapoError(500, "Internal Server Error")
