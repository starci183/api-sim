import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { SapoStore } from "./sapo.contracts"
import { tokenFormOf } from "./sapo-oauth.policy"
import { storeInPath } from "./sapo-path.policy"
import { accessTokenOf, basicOf } from "./sapo-secret.policy"

type Vendor = Required<SimulationVendor<SapoStore>>

const OAUTH = /\/admin\/oauth\/(authorize|access_token)$/

/**
 * Whose call it is: the client id opens the permission page and buys the token, every other call carries the private
 * app's key and secret or a given token. A path that names a shop is that shop's only.
 */
export const sapoOwns: Vendor["owns"] = (request, { state, settings }) => {
    const { path, query, headers } = request
    const named = storeInPath(path)
    if (named !== null && named !== state.alias) return false
    const { apiKey = "", apiSecret = "", clientId = "" } = settings.values
    const step = OAUTH.exec(path)?.[1]
    if (step === "authorize") return matchesSecret(query.get("client_id") ?? "", clientId)
    if (step === "access_token") return matchesSecret(tokenFormOf(request).get("client_id") ?? "", clientId)
    const [key, secret] = basicOf(headers.authorization)
    if (matchesSecret(key, apiKey) && matchesSecret(secret, apiSecret)) return true
    const token = accessTokenOf(headers)
    return state.grants.some((grant) => matchesSecret(token, grant.token))
}

/** The connected app keeps its tokens and its webhooks. */
export const sapoKeep: Vendor["keep"] = (old, fresh) => {
    fresh.grants = old.grants
    fresh.webhooks = old.webhooks
}
