import type { SimulationResponse } from "@modules/platform/simulation-vendor"

/** A successful answer of the user API with its data fields. */
export const sepayData = (data: object): SimulationResponse => ({
    status: 200,
    json: { status: 200, error: null, messages: { success: true }, ...data },
})

// guess: SePay documents no error body, so errors keep the shape of the other answers
const failure = (status: number, error: string): SimulationResponse => ({
    status,
    json: { status, error, messages: { success: false } },
})

/** A missing or wrong token. Guess: the status is not documented. */
export const sepayUnauthorized = (): SimulationResponse => failure(401, "Unauthorized")

/** An unknown path or an unknown id. Guess: the status is not documented. */
export const sepayNotFound = (): SimulationResponse => failure(404, "Not Found")

/** More than two calls a second; the header says how many seconds to wait. The body is a guess. */
export const sepayTooManyRequests = (): SimulationResponse => ({
    ...failure(429, "Too Many Requests"),
    headers: { "x-sepay-userapi-retry-after": "1" },
})

/** The 500 of the simulator. Guess: SePay documents none. */
export const sepayServerError = (): SimulationResponse => failure(500, "Internal Server Error")
