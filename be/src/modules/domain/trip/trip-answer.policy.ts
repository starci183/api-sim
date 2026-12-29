import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"

// guess: HTTP statuses are not documented; a refusal is told in the body
const OK = 200

const LANGUAGE = "en-US"

/** A successful chat answer with its `result` or `results`. */
export const tripOk = (extra: Readonly<Record<string, unknown>> = {}): SimulationResponse => ({
    status: OK,
    json: { languageCode: LANGUAGE, status: "Success", code: "0", message: "Success", ...extra },
})

/** A refused call with Trip's code. */
export const tripError = (code: string, message: string): SimulationResponse => ({
    status: OK,
    json: { languageCode: LANGUAGE, status: "Failed", code, message },
})

/** A received order report; `status` only says that the data arrived. */
export const tripReceived = (extra: Readonly<Record<string, unknown>>): SimulationResponse => ({
    status: OK,
    json: { languageCode: LANGUAGE, status: "Success", ...extra },
})

/** True for a call of the order API, which names a refused caller with its own code. */
const isOrderCall = (request: SimulationRequest): boolean => request.path.startsWith("/order/")

/** The refusal of a caller whose `Code` or `Authorization` is wrong or no longer good. */
export const tripUnauthorized = (request: SimulationRequest): SimulationResponse =>
    isOrderCall(request) ? tripError("CB0001", "Authorization required") : tripError("BM000018", "Authorization failed")

/** The 500; guess: the real body is not documented. */
export const tripServerError = (request: SimulationRequest): SimulationResponse => ({
    status: 500,
    json: {
        languageCode: LANGUAGE,
        status: "Failed",
        code: isOrderCall(request) ? "CB1005" : "BM000013",
        message: "System error",
    },
})

/** The answer of a path that is not simulated. */
export const tripNotFound = (): SimulationResponse => ({
    status: 404,
    json: { languageCode: LANGUAGE, status: "Failed", code: "CB1005", message: "Unknown interface" },
})
