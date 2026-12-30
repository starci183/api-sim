import type { SimulationResponse } from "@modules/platform/simulation-vendor"
import { kiotvietWords } from "./kiotviet-words.policy"

const OK = 200

/** A successful answer. */
export const kiotvietOk = (json: unknown): SimulationResponse => ({ status: OK, json })

/** The answer of a delete. */
export const kiotvietDeleted = (key: "message.deleted" | "message.hookDeleted"): SimulationResponse =>
    kiotvietOk({ message: kiotvietWords(key) })

/** A refusal. Assumed: KiotViet documents no error body and no codes; a client should read the HTTP status only. */
export const kiotvietError = (
    status: number,
    message: string,
    errorCode = "ValidationException",
): SimulationResponse => ({
    status,
    json: { responseStatus: { errorCode, message, errors: [] } },
})

/** A missing, expired or foreign token, or a store name that does not fit it. */
export const kiotvietUnauthorized = (): SimulationResponse =>
    kiotvietError(401, "Unauthorized", "UnauthorizedException")

/** A thing that is not there. */
export const kiotvietMissing = (what: string): SimulationResponse =>
    kiotvietError(404, `${what} was not found`, "NotFoundException")

/** More GET calls than an hour takes. */
export const kiotvietLimited = (): SimulationResponse =>
    kiotvietError(429, "Too many requests", "TooManyRequestsException")

/** The 500; assumed like every error body. */
export const kiotvietServerError = (): SimulationResponse => kiotvietError(500, "Internal server error", "Exception")

/** The answer of a path that is not simulated. */
export const kiotvietNotFound = (): SimulationResponse => kiotvietMissing("The resource")
