import { HttpException } from "@nestjs/common"
import { ErrorsErrorCode } from "./errors/errors.error"
import type { ErrorDescription } from "./errors.contracts"

const BAD_REQUEST = 400
const NOT_FOUND = 404
const PAYLOAD_TOO_LARGE = 413
/** The refusals of the framework that say the request itself cannot be read. */
const UNREADABLE: ReadonlySet<number> = new Set([BAD_REQUEST, 405, 415])

/**
 * The status the framework or the body parser refused a request with. A `status` on any other error is no statement about
 * this request (it may be the answer of a server the app called), so it counts only on an error marked for the caller.
 */
const refusedWith = (error: unknown): number | undefined => {
    if (error instanceof HttpException) return error.getStatus()
    if (!(error instanceof Error)) return undefined
    if (Reflect.get(error, "expose") !== true && !(error instanceof URIError)) return undefined
    const status: unknown = Reflect.get(error, "status")
    return typeof status === "number" ? status : undefined
}

/** Describes a request the framework refused before any door answered: too large, unreadable or for no door; null for every other failure. */
export const transportFault = (error: unknown): ErrorDescription | null => {
    const status = refusedWith(error)
    if (status === undefined) return null
    if (status === PAYLOAD_TOO_LARGE) {
        const limit: unknown = Reflect.get(Object(error), "limit")
        const params = typeof limit === "number" ? { limit } : {}
        return { code: ErrorsErrorCode.BodyTooLarge, kind: "invalid", status, params }
    }
    if (status === NOT_FOUND) return { code: ErrorsErrorCode.DoorMissing, kind: "not-found", status, params: {} }
    if (UNREADABLE.has(status)) {
        return { code: ErrorsErrorCode.RequestUnreadable, kind: "invalid", status: BAD_REQUEST, params: {} }
    }
    return null
}
