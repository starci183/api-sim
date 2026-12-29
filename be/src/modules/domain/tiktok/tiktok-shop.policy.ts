import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { sameSecret } from "./tiktok-secret.policy"
import type { TiktokState } from "./tiktok.contracts"

type Vendor = Required<SimulationVendor<TiktokState>>

const OAUTH = "/v2/oauth/"
const UPLOADS = "/upload/video/"

/**
 * Whose call it is: the client key opens the sign-in page and buys the tokens, an upload address belongs to the shop
 * whose app started the publish, and the access token carries every other call.
 */
export const tiktokOwns: Vendor["owns"] = ({ path, query, headers, rawBody }, { state, settings }) => {
    const isOwnClient = (key: string | null): boolean => sameSecret(key ?? "", settings.values.clientKey ?? "")
    if (path === "/v2/auth/authorize") return isOwnClient(query.get("client_key"))
    if (path.startsWith(OAUTH)) return isOwnClient(new URLSearchParams(rawBody.toString("utf8")).get("client_key"))
    if (path.startsWith(UPLOADS)) return state.publishes.some(({ id }) => id === path.slice(UPLOADS.length))
    return state.grants.some(({ accessToken }) => sameSecret(headers.authorization ?? "", `Bearer ${accessToken}`))
}

/** Whoever allowed the app stays connected, on the account the tokens were given for. */
export const tiktokKeep: Vendor["keep"] = (old, fresh) => {
    fresh.grants = old.grants
    const missing = old.accounts.filter(
        ({ profileId }) =>
            old.grants.some((grant) => grant.profileId === profileId) &&
            !fresh.accounts.some((account) => account.profileId === profileId),
    )
    fresh.accounts.push(...missing)
}
