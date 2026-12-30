import { matchesSecret } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { KiotVietStore } from "./kiotviet.contracts"

/** The documented life of a token: one day. */
export const TOKEN_SECONDS = 86_400
const TOKEN_HEX = 64
const KEPT_TOKENS = 20
const SCOPE = "PublicApi.Access"

// assumed: the body of a refused token call is not documented
const refused = (error: string): SimulationResponse => ({ status: 400, json: { error } })

const issue = (request: SimulationRequest, context: SimulationContext<KiotVietStore>): SimulationResponse => {
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const { values } = context.settings
    const isClient =
        matchesSecret(form.get("client_id") ?? "", values.clientId ?? "") &&
        matchesSecret(form.get("client_secret") ?? "", values.clientSecret ?? "")
    if (!isClient || values.apiOn !== "true") return refused("invalid_client")
    if (form.get("grant_type") !== "client_credentials") return refused("unsupported_grant_type")
    // the page writes `scopes`; `scope` is accepted too
    if ((form.get("scopes") ?? form.get("scope")) !== SCOPE) return refused("invalid_scope")
    const value = `sim_kv_${context.randomHex(TOKEN_HEX)}`
    const expiresAt = new Date(context.now().getTime() + TOKEN_SECONDS * 1000).toISOString()
    // a new token does not end the ones before it, as with any client-credentials token
    context.state.tokens = [...context.state.tokens, { value, expiresAt }].slice(-KEPT_TOKENS)
    return { status: 200, json: { access_token: value, expires_in: TOKEN_SECONDS, token_type: "Bearer" } }
}

/** `POST /connect/token` of `id.kiotviet.vn`. */
export const KIOTVIET_TOKEN_ROUTE: SimulationRoute<KiotVietStore> = {
    method: "POST",
    pattern: "/connect/token",
    access: "open",
    handle: issue,
}
