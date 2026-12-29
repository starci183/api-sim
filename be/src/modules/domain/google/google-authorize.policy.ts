import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { sameSecret } from "./google-secret.policy"
import { GOOGLE_KNOWN_SCOPES } from "./google.templates"

const ID_HEX = 24

// the real page is an HTML error on accounts.google.com; no redirect happens
const page = (error: string): SimulationResponse => ({
    status: 400,
    headers: { "content-type": "text/plain; charset=utf-8" },
    body: `Error 400: ${error}`,
})

const redirectable = (uri: string): boolean => {
    const url = URL.canParse(uri) ? new URL(uri) : null
    return url !== null && (url.protocol === "https:" || url.protocol === "http:")
}

const challengeOf = (query: URLSearchParams): string | null => {
    const challenge = query.get("code_challenge")
    if (challenge === null) return null
    return query.get("code_challenge_method") === "S256" ? challenge : `plain:${challenge}`
}

const authorize = (request: SimulationRequest, context: SimulationContext<GoogleState>): SimulationResponse => {
    const { query } = request
    const clientId = query.get("client_id") ?? ""
    const redirectUri = query.get("redirect_uri") ?? ""
    const scopes = (query.get("scope") ?? "").split(" ").filter((scope) => scope !== "")
    if (!sameSecret(clientId, context.settings.values.clientId ?? "")) return page("invalid_client")
    if (!redirectable(redirectUri)) return page("redirect_uri_mismatch")
    if (query.get("response_type") !== "code") return page("unsupported_response_type")
    if (scopes.length === 0 || !scopes.every((scope) => GOOGLE_KNOWN_SCOPES.includes(scope)))
        return page("invalid_scope")
    const method = query.get("code_challenge_method")
    if (method !== null && method !== "S256" && method !== "plain") return page("invalid_request")
    const nonce = query.get("nonce")
    // the state holds no nonce, so it rides inside the opaque request id and code
    const suffix = nonce === null ? [] : [Buffer.from(nonce).toString("base64url")]
    const id = [context.randomHex(ID_HEX), ...suffix].join(".")
    context.state.signInRequests.push({
        id,
        clientId,
        redirectUri,
        state: query.get("state"),
        scopes,
        offline: query.get("access_type") === "offline",
        codeChallenge: challengeOf(query),
        loginHint: query.get("login_hint"),
        at: context.now().toISOString(),
    })
    const screen = context.screenUrl(`/google/consent?request=${encodeURIComponent(id)}`)
    return { status: 302, headers: { location: screen } }
}

/** The sign-in page of `accounts.google.com`. */
export const GOOGLE_AUTHORIZE_ROUTE: SimulationRoute<GoogleState> = {
    method: "GET",
    pattern: "/o/oauth2/v2/auth",
    access: "open",
    handle: authorize,
}
