import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { DynamicsState } from "./dynamics365.contracts"
import { bearerOf, clientOf, sameSecret } from "./dynamics365-token.policy"

type Vendor = Required<SimulationVendor<DynamicsState>>

/** Whose call it is: the tenant or the client id buys a token, and the token carries every other call. */
export const dynamicsOwns: Vendor["owns"] = (request, { state, settings }) => {
    const tenant = /^\/([^/]+)\/oauth2\/v2\.0\/token$/.exec(request.path)?.[1]
    if (tenant !== undefined)
        return (
            tenant.toLowerCase() === settings.values.tenantId?.toLowerCase() ||
            sameSecret(clientOf(request).id, settings.values.clientId ?? "")
        )
    const token = bearerOf(request)
    return state.tokens.some(({ value }) => sameSecret(token, value))
}

/** The connected app keeps its tokens. */
export const dynamicsKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = old.tokens
}
