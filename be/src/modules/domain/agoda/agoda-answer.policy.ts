import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"

/** The id of an answer the engine asks for without a request context. */
const NO_REQUEST = "00000000-0000-4000-8000-000000000000"

/** Where the messaging calls live on the host. */
export const AGODA_MESSAGING = "/api/v1/messaging"

/** A UUID made of thirty-two random hex characters. */
export const uuidOf = (hex: string): string =>
    `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`

const envelope = (ruid: string, status: number, data: unknown, errors: ReadonlyArray<unknown>): SimulationResponse => ({
    status,
    headers: { "x-request-id": ruid, ...(errors.length === 0 ? { "cache-control": "no-store" } : {}) },
    json: { data, errors, warnings: [], meta: { ruid } },
})

/** A messaging answer with data. */
export const agodaData = (ruid: string, data: unknown, status = 200): SimulationResponse =>
    envelope(ruid, status, data, [])

/** A refused messaging call with Agoda's code, and the field at fault when there is one. */
export const agodaRefusal = (
    ruid: string,
    status: number,
    code: string,
    message: string,
    field?: string,
): SimulationResponse => envelope(ruid, status, null, [{ code, message, ...(field ? { field } : {}) }])

/** A 500, in the shape of the side of the host that was called. */
export const agodaServerError = (request: SimulationRequest): SimulationResponse => {
    if (request.path.startsWith(AGODA_MESSAGING))
        return agodaRefusal(NO_REQUEST, 500, "INTERNAL_ERROR", "Internal error")
    return { status: 500, json: { error: "server_error", error_description: "Internal error" } }
}

/** A token that ran out: the messaging API answers 401, the XML API 403. */
export const agodaExpired = (request: SimulationRequest): SimulationResponse => {
    if (request.path.startsWith(AGODA_MESSAGING))
        return agodaRefusal(NO_REQUEST, 401, "AUTHENTICATION_REQUIRED", "Authentication is required")
    return { status: 403, headers: { "content-type": "text/plain" }, body: "Forbidden" }
}

/** A path that is not simulated. */
export const agodaNotFound = (request: SimulationRequest): SimulationResponse => {
    if (request.path.startsWith(AGODA_MESSAGING))
        return agodaRefusal(NO_REQUEST, 404, "RESOURCE_NOT_FOUND", "Resource not found")
    return { status: 404, headers: { "content-type": "text/plain" }, body: "Not Found" }
}
