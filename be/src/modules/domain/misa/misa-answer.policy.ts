import type { SimulationResponse } from "@modules/platform/simulation-vendor"

// guess: MISA documents no HTTP status per error code
const OK = 200

/** A successful answer in MISA's envelope. */
export const misaOk = (data: unknown): SimulationResponse => ({
    status: OK,
    json: { Success: true, ErrorCode: "", ErrorMessage: "", Data: data },
})

/** A refused call in MISA's envelope; `extra` holds the fields some codes add. */
export const misaError = (
    code: string,
    message: string,
    status: number = OK,
    extra: Readonly<Record<string, unknown>> = {},
): SimulationResponse => ({ status, json: { Success: false, ErrorCode: code, ErrorMessage: message, ...extra } })

/** A body that is wrong. */
export const misaBadParam = (message: string): SimulationResponse => misaError("InvalidParam", message)

/** The answer to a token that ran out. */
export const misaExpired = (): SimulationResponse => misaError("ExpiredToken", "The access token has expired.", 401)

/** The 500. */
export const misaServerError = (): SimulationResponse => misaError("Exception", "Unknown error.", 500)

/** The answer of a path that is not simulated. */
export const misaNotFound = (): SimulationResponse => misaError("Exception", "This API is not simulated.", 404)
