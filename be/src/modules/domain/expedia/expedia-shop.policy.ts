import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { ExpediaState } from "./expedia.contracts"
import { basicCredentialsOf, EXPEDIA_TOKEN_PATH } from "./expedia-token.policy"

type Vendor = Required<SimulationVendor<ExpediaState>>

/** Whose call it is: the API key buys a token, and the token carries every other call. */
export const expediaOwns: Vendor["owns"] = ({ path, headers }, { state, settings }) => {
    const authorization = headers.authorization ?? ""
    if (path === EXPEDIA_TOKEN_PATH) {
        const id = basicCredentialsOf(authorization)?.id ?? ""
        return matchesSecret(id, settings.values.clientId ?? "")
    }
    const value = authorization.split(" ")[1] ?? ""
    return state.tokens.some((held) => matchesSecret(value, held.value))
}

/** The connected app keeps its tokens and what it registered. */
export const expediaKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = old.tokens
    fresh.callbacks = old.callbacks
    fresh.subscriptions = old.subscriptions
}
