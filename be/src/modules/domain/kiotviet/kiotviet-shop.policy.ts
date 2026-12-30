import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { KiotVietStore } from "./kiotviet.contracts"
import { bearerOf, matchesSecret } from "./kiotviet-secret.policy"

type Vendor = Required<SimulationVendor<KiotVietStore>>

/** Whose call it is: the client id buys the token, and the token carries every other call. */
export const kiotvietOwns: Vendor["owns"] = ({ path, headers, rawBody }, { state, settings }) => {
    if (path === "/connect/token") {
        const given = new URLSearchParams(rawBody.toString("utf8")).get("client_id")
        return matchesSecret(given ?? "", settings.values.clientId ?? "")
    }
    const given = bearerOf(headers.authorization)
    return state.tokens.some((token) => matchesSecret(given, token.value))
}

/** The connected app keeps its tokens and its registered webhooks. */
export const kiotvietKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = old.tokens
    fresh.webhooks = old.webhooks
}
