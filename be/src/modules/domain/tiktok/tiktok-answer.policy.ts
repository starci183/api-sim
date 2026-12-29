import { createHash } from "node:crypto"
import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"

const LOG_ID_LENGTH = 32

/** The `{data, error}` envelope of a successful call. */
export const tiktokData = (data: object, logId: string): SimulationResponse => ({
    status: 200,
    json: { data, error: { code: "ok", message: "", log_id: logId } },
})

/** A refused call of the v2 API. */
export const tiktokRefusal = (status: number, code: string, message: string, logId: string): SimulationResponse => ({
    status,
    json: { data: {}, error: { code, message, log_id: logId } },
})

// guess: the OAuth error page lists the codes but not their HTTP statuses
/** A refused call of the OAuth endpoints, which have their own shape. */
export const tiktokOauthRefusal = (
    error: string,
    description: string,
    logId: string,
    status = 400,
): SimulationResponse => ({ status, json: { error, error_description: description, log_id: logId } })

/** A log id for answers made without a context: the same call gives the same id. */
const logIdOf = (request: SimulationRequest): string =>
    createHash("sha256").update(request.path).update(request.rawBody).digest("hex").slice(0, LOG_ID_LENGTH)

/** An access token that is missing, unknown, expired or removed. */
export const tiktokTokenInvalid = (logId: string): SimulationResponse =>
    tiktokRefusal(401, "access_token_invalid", "Access token is invalid, please refresh token and retry", logId)

/** The answer of mode `expired`. */
export const tiktokExpired = (request: SimulationRequest): SimulationResponse => tiktokTokenInvalid(logIdOf(request))

/** The 500 of the simulator, in the shape of the endpoint that was called. */
export const tiktokServerError = (request: SimulationRequest): SimulationResponse =>
    request.path.startsWith("/v2/oauth/")
        ? tiktokOauthRefusal("server_error", "An internal server error occurred.", logIdOf(request), 500)
        : tiktokRefusal(500, "internal_error", "Internal server error", logIdOf(request))

// guess: the docs name no answer for an unknown path
/** The answer to a path the simulator does not have. */
export const tiktokNotFound = (request: SimulationRequest): SimulationResponse =>
    tiktokRefusal(404, "invalid_params", "Unknown path", logIdOf(request))
