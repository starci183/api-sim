import type { SimulationResponse } from "@modules/platform/simulation-vendor"

// guess: Zalo answers its errors with HTTP 200 and a negative `error`
const OK = 200

/** A successful answer. */
export const zaloOk = (data?: unknown, extra: Readonly<Record<string, unknown>> = {}): SimulationResponse => ({
    status: OK,
    json: { ...(data === undefined ? {} : { data }), ...extra, error: 0, message: "Success" },
})

/** A refused API call with Zalo's code. */
export const zaloError = (error: number, message: string): SimulationResponse => ({
    status: OK,
    json: { error, message },
})

/** A refused OAuth call. */
export const zaloOauthError = (error: number, reason: string): SimulationResponse => ({
    status: OK,
    json: { error, error_name: reason, error_reason: reason, error_description: reason },
})

/** The answer of an `openapi.zalo.me` path that is not simulated. */
export const zaloNotFound = (): SimulationResponse => ({
    status: 404,
    json: { error: -209, message: "Not supported this api" },
})

/** The 500; guess: the real body is not documented. */
export const zaloServerError = (): SimulationResponse => ({
    status: 500,
    json: { error: -200, message: "Send message failed" },
})

/** The answer to a token that ran out. */
export const zaloExpired = (): SimulationResponse => zaloError(-220, "access_token is expired or removed")
