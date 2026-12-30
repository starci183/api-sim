import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { AgodaState } from "./agoda.contracts"
import { AGODA_TOKEN_PATH } from "./agoda-token.policy"

type Vendor = Required<SimulationVendor<AgodaState>>

/** Whose call it is: the client id buys a token, and the token carries every other call. */
export const agodaOwns: Vendor["owns"] = ({ path, headers, rawBody }, { state, settings }) => {
    if (path === AGODA_TOKEN_PATH) {
        const id = new URLSearchParams(rawBody.toString("utf8")).get("client_id") ?? ""
        return matchesSecret(id, settings.values.clientId ?? "")
    }
    const value = (headers.authorization ?? "").split(" ")[1] ?? ""
    return state.tokens.some((held) => matchesSecret(value, held.value))
}

/** The connected app keeps its tokens. */
export const agodaKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = old.tokens
}
