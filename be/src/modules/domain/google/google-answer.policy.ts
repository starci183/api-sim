import type { SimulationResponse } from "@modules/platform/simulation-vendor"

const STATUS_NAMES: Readonly<Record<number, string>> = {
    400: "INVALID_ARGUMENT",
    401: "UNAUTHENTICATED",
    403: "PERMISSION_DENIED",
    404: "NOT_FOUND",
    409: "ALREADY_EXISTS",
    410: "FAILED_PRECONDITION",
    429: "RESOURCE_EXHAUSTED",
    500: "INTERNAL",
}

/** An error of a Google API in the shape every client library reads. */
export const googleError = (code: number, reason: string, message: string): SimulationResponse => ({
    status: code,
    json: {
        error: {
            code,
            message,
            errors: [{ message, domain: "global", reason }],
            status: STATUS_NAMES[code] ?? "UNKNOWN",
        },
    },
})

/** An error as the general rules of Google's APIs (google.aip.dev/193) give it: no list of `errors`, which only the older APIs add. */
export const googleStatus = (code: number, message: string): SimulationResponse => ({
    status: code,
    json: { error: { code, message, status: STATUS_NAMES[code] ?? "UNKNOWN" } },
})

/** An error of an OAuth endpoint. */
export const googleOauthError = (error: string, description: string, status = 400): SimulationResponse => ({
    status,
    json: { error, error_description: description },
})

/** A successful JSON answer. */
export const googleOk = (json: unknown): SimulationResponse => ({ status: 200, json })

/** A successful answer with no body. */
export const googleEmpty = (): SimulationResponse => ({ status: 204 })

/** The answer to a path or thing that is not there. */
export const googleNotFound = (): SimulationResponse => googleError(404, "notFound", "Not Found")

/** The 500 of a Google API. */
export const googleServerError = (): SimulationResponse => googleError(500, "backendError", "Backend Error")

/** The 401 of a token that is missing, unknown, revoked or too old. */
export const googleUnauthorized = (): SimulationResponse => ({
    ...googleError(
        401,
        "authError",
        "Request had invalid authentication credentials. Expected OAuth 2 access token, login cookie or other valid authentication credential.",
    ),
    headers: { "www-authenticate": 'Bearer realm="https://accounts.google.com/", error="invalid_token"' },
})

/** The 403 of a call the granted scopes do not cover. */
export const googleForbidden = (): SimulationResponse => ({
    ...googleError(403, "insufficientPermissions", "Request had insufficient authentication scopes."),
    headers: { "www-authenticate": 'Bearer realm="https://accounts.google.com/", error="insufficient_scope"' },
})
