import { matchesSecret } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { ExpediaState } from "./expedia.contracts"

/** The path of the OAuth 2.0 token service on `api.expediagroup.com`. */
export const EXPEDIA_TOKEN_PATH = "/identity/oauth2/v3/token"

/** The lifetime in the documented example; an app must read `expires_in`. */
const LIFE_SECONDS = 1799
const TOKEN_HEX = 48
const KEPT_TOKENS = 20
/** The scopes of the documented example. */
const SCOPE = "lodging-supply.graphql.api lodging-supply.property-status.get lodging-supply.reservation.all"

/** The two halves of an HTTP Basic header. */
export interface ExpediaBasic {
    /** The API key. */
    readonly id: string
    /** Its secret. */
    readonly secret: string
}

/** The credentials of a `Basic` header, or null when there are none to read. */
export const basicCredentialsOf = (authorization: string): ExpediaBasic | null => {
    const [scheme, value] = authorization.split(" ")
    if (scheme !== "Basic" || !value) return null
    const decoded = Buffer.from(value, "base64").toString("utf8")
    const colon = decoded.indexOf(":")
    return colon < 1 ? null : { id: decoded.slice(0, colon), secret: decoded.slice(colon + 1) }
}

const refusal = (status: number, error: string, description: string): SimulationResponse => ({
    status,
    json: { error, error_description: description },
})

const token = (request: SimulationRequest, context: SimulationContext<ExpediaState>): SimulationResponse => {
    const isForm = (request.headers["content-type"] ?? "").startsWith("application/x-www-form-urlencoded")
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const grant = form.get("grant_type") ?? request.query.get("grant_type")
    if (!isForm || !grant) return refusal(400, "invalid_request", "The grant_type or the content type is missing.")
    if (grant !== "client_credentials")
        return refusal(400, "unsupported_grant_type", "Only client_credentials is supported.")
    const given = basicCredentialsOf(request.headers.authorization ?? "")
    const { clientId = "", clientSecret = "" } = context.settings.values
    if (!given || !matchesSecret(given.id, clientId) || !matchesSecret(given.secret, clientSecret))
        return refusal(401, "invalid_client", "The credentials are wrong.")
    const value = `sim_eg_${context.randomHex(TOKEN_HEX)}`
    const expiresAt = new Date(context.now().getTime() + LIFE_SECONDS * 1000).toISOString()
    context.state.tokens = [...context.state.tokens, { value, expiresAt, valid: true }].slice(-KEPT_TOKENS)
    return { status: 200, json: { access_token: value, token_type: "bearer", expires_in: LIFE_SECONDS, scope: SCOPE } }
}

/** Whether the call carries a token that still works. */
export const hasLivingToken = (request: SimulationRequest, context: SimulationContext<ExpediaState>): boolean => {
    const [scheme, value] = (request.headers.authorization ?? "").split(" ")
    if (scheme !== "Bearer" || !value) return false
    const now = context.now().getTime()
    return context.state.tokens.some(
        (held) => held.valid && Date.parse(held.expiresAt) > now && matchesSecret(value, held.value),
    )
}

/** The token service of `api.expediagroup.com`. */
export const EXPEDIA_TOKEN_ROUTE: SimulationRoute<ExpediaState> = {
    method: "POST",
    pattern: EXPEDIA_TOKEN_PATH,
    access: "open",
    handle: token,
}
