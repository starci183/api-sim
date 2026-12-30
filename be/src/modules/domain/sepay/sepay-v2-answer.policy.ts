import type { SimulationResponse } from "@modules/platform/simulation-vendor"

const failure = (status: number, message: string, code: string): SimulationResponse => ({
    status,
    json: { status: "error", message, error_code: code },
})

/** A successful answer of API v2: the payload is always under `data`; a list adds `meta`. */
export const sepayV2Data = (data: unknown, meta?: object): SimulationResponse => ({
    status: 200,
    json: { status: "success", data, ...(meta === undefined ? {} : { meta }) },
})

/** A missing or wrong token. */
export const sepayV2Unauthorized = (message: string = "Invalid API key"): SimulationResponse =>
    failure(401, message, "unauthorized")

/** An unknown path or id. Guess: SePay documents the status, not the body. */
export const sepayV2NotFound = (): SimulationResponse => failure(404, "Not found", "not_found")

/** A wrong query value. Guess: SePay documents 422 with an `error_code`, not when or which. */
export const sepayV2Invalid = (message: string): SimulationResponse => failure(422, message, "validation_error")

/** The 500. Guess: SePay documents none. */
export const sepayV2ServerError = (): SimulationResponse => failure(500, "Internal server error", "server_error")

/** More than three calls a second, with the documented headers. */
export const sepayV2TooManyRequests = (): SimulationResponse => ({
    ...failure(429, "Too many requests", "rate_limited"),
    headers: {
        "retry-after": "1",
        "x-ratelimit-limit": "3",
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": "1",
    },
})
