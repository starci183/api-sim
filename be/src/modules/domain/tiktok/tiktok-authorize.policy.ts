import type { SimulationContext, SimulationResponse, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { TiktokState } from "./tiktok.contracts"
import { TIKTOK_SCOPES } from "./tiktok.templates"

const REQUEST_ID_LENGTH = 24
const KEPT_REQUESTS = 20

// guess: the real page shows its own error; the simulator never redirects a call it could not check
const errorPage = (reason: string): SimulationResponse => ({
    status: 400,
    headers: { "content-type": "text/plain; charset=utf-8" },
    body: `Authorization refused: ${reason}`,
})

/** A redirect address the simulator may send a browser to: absolute, http or https. */
const isRedirect = (value: string): boolean =>
    URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol)

const authorize = (query: URLSearchParams, context: SimulationContext<TiktokState>): SimulationResponse => {
    const clientKey = query.get("client_key") ?? ""
    const redirectUri = query.get("redirect_uri") ?? ""
    const scopes = (query.get("scope") ?? "").split(",").filter((scope) => scope !== "")
    const method = query.get("code_challenge_method")
    if (!clientKey || clientKey !== context.settings.values.clientKey) return errorPage("unknown client_key")
    if (!isRedirect(redirectUri)) return errorPage("redirect_uri must be an http or https address")
    if (scopes.length === 0 || !scopes.every((scope) => TIKTOK_SCOPES.includes(scope)))
        return errorPage("scope must list known scopes, separated by commas")
    if (query.get("response_type") !== "code") return errorPage("response_type must be code")
    if (method !== null && method !== "S256") return errorPage("code_challenge_method must be S256")
    const id = context.randomHex(REQUEST_ID_LENGTH)
    const pending = {
        id,
        clientKey,
        redirectUri,
        state: query.get("state"),
        scopes,
        codeChallenge: query.get("code_challenge"),
        at: context.now().toISOString(),
    }
    context.state.signInRequests = [pending, ...context.state.signInRequests].slice(0, KEPT_REQUESTS)
    return { status: 302, headers: { location: context.screenUrl(`/tiktok/authorize?request=${id}`) }, body: "" }
}

/** The sign-in address of `www.tiktok.com`. */
export const TIKTOK_AUTHORIZE_ROUTE: SimulationRoute<TiktokState> = {
    method: "GET",
    pattern: "/v2/auth/authorize",
    access: "open",
    handle: ({ query }, context) => authorize(query, context),
}
