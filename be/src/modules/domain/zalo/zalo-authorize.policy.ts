import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { ZaloStore } from "./zalo-store.contracts"

const ID_HEX = 24

const webAddress = (uri: string): boolean => {
    const url = URL.canParse(uri) ? new URL(uri) : null
    return url !== null && (url.protocol === "https:" || url.protocol === "http:")
}

const permission = (request: SimulationRequest, context: SimulationContext<ZaloStore>): SimulationResponse => {
    const appId = request.query.get("app_id") ?? ""
    const redirectUri = request.query.get("redirect_uri") ?? ""
    // guess: the real page shows its own error text and does not redirect
    if (!matchesSecret(appId, context.settings.values.appId ?? "") || !webAddress(redirectUri))
        return { status: 400, headers: { "content-type": "text/plain" }, body: "Invalid app_id or redirect_uri" }
    const id = context.randomHex(ID_HEX)
    context.state.signInRequests.push({
        id,
        appId,
        redirectUri,
        state: request.query.get("state"),
        codeChallenge: request.query.get("code_challenge"),
        at: context.now().toISOString(),
    })
    return { status: 302, headers: { location: context.screenUrl(`/zalo/permission?request=${id}`) } }
}

/** The permission page of `oauth.zaloapp.com`. */
export const ZALO_AUTHORIZE_ROUTE: SimulationRoute<ZaloStore> = {
    method: "GET",
    pattern: "/v4/oa/permission",
    access: "open",
    handle: permission,
}
