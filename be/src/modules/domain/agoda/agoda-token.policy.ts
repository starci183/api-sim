import { matchesSecret } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { AgodaState } from "./agoda.contracts"

/** The path of the OAuth 2.0 token call. */
export const AGODA_TOKEN_PATH = "/token-based-authentication/v2/exchange"

const LIFE_SECONDS = 3600
const TOKEN_HEX = 48
const KEPT_TOKENS = 20

const refusal = (status: number, error: string, description: string): SimulationResponse => ({
    status,
    json: { error, error_description: description },
})

const token = (request: SimulationRequest, context: SimulationContext<AgodaState>): SimulationResponse => {
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const id = form.get("client_id")
    const secret = form.get("client_secret")
    const isForm = (request.headers["content-type"] ?? "").startsWith("application/x-www-form-urlencoded")
    if (!isForm || !form.get("grant_type") || !id || !secret)
        return refusal(400, "invalid_request", "A required parameter is missing or the body is not form-encoded.")
    if (form.get("grant_type") !== "client_credentials")
        return refusal(400, "unsupported_grant_type", "Only client_credentials is supported.")
    const { clientId = "", clientSecret = "" } = context.settings.values
    if (!matchesSecret(id, clientId) || !matchesSecret(secret, clientSecret))
        return refusal(401, "invalid_client", "The client id or secret is wrong.")
    const value = `sim_agt_${context.randomHex(TOKEN_HEX)}`
    const expiresAt = new Date(context.now().getTime() + LIFE_SECONDS * 1000).toISOString()
    context.state.tokens = [...context.state.tokens, { value, expiresAt, valid: true }].slice(-KEPT_TOKENS)
    return { status: 200, json: { access_token: value, token_type: "Bearer", expires_in: LIFE_SECONDS } }
}

/** Whether the call carries a token that still works. */
export const hasLivingToken = (request: SimulationRequest, context: SimulationContext<AgodaState>): boolean => {
    const [scheme, value] = (request.headers.authorization ?? "").split(" ")
    if (scheme !== "Bearer" || !value) return false
    const now = context.now().getTime()
    return context.state.tokens.some(
        (held) => held.valid && Date.parse(held.expiresAt) > now && matchesSecret(value, held.value),
    )
}

/** The token exchange of `supply.agoda.com`. */
export const AGODA_TOKEN_ROUTE: SimulationRoute<AgodaState> = {
    method: "POST",
    pattern: AGODA_TOKEN_PATH,
    access: "open",
    handle: token,
}
