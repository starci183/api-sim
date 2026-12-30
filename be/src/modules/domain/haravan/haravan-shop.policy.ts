import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { bearerToken, matchesSecret } from "@modules/platform/primitives"
import type { HaravanStore } from "./haravan.contracts"

type Vendor = Required<SimulationVendor<HaravanStore>>

/**
 * Whose call it is: the client id opens the permission page and buys tokens; every other call carries a bearer token,
 * the store's own private one or one given out to an app.
 */
export const haravanOwns: Vendor["owns"] = ({ path, query, headers, rawBody }, { state, settings }) => {
    const { appId = "", accessToken = "" } = settings.values
    const isOwnClient = (clientId: string | null): boolean => matchesSecret(clientId ?? "", appId)
    if (path === "/connect/authorize") return isOwnClient(query.get("client_id"))
    if (path === "/connect/token" || path === "/connect/revocation")
        return isOwnClient(new URLSearchParams(rawBody.toString("utf8")).get("client_id"))
    const token = bearerToken(headers.authorization)
    return matchesSecret(token, accessToken) || state.grants.some((grant) => matchesSecret(token, grant.token))
}

/** The connected app keeps its tokens and its subscription. */
export const haravanKeep: Vendor["keep"] = (old, fresh) => {
    fresh.grants = old.grants
    fresh.subscription = old.subscription
}

/**
 * Ends the access tokens given to apps. With a refresh token among them the app can get a new one; the private token
 * has none, so without one the mode stays.
 */
export const haravanExpire: Vendor["expireTokens"] = (state) => {
    for (const grant of state.grants) grant.expiresAt = new Date(0).toISOString()
    return state.grants.some((grant) => grant.refresh !== null)
}
