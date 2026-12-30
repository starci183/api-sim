import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError, zaloExpired } from "./zalo-answer.policy"

/** The work of one call with a living access token. */
export type ZaloWork = (
    request: SimulationRequest,
    context: SimulationContext<ZaloStore>,
) => SimulationResponse | Promise<SimulationResponse>

/** Which host answers: the template host names a bad token with its own code. */
export type ZaloHost = "openapi" | "business"

const refusal = (
    request: SimulationRequest,
    context: SimulationContext<ZaloStore>,
    host: ZaloHost,
): SimulationResponse | null => {
    const pair = context.state.tokens
    if (!pair || !matchesSecret(request.headers.access_token ?? "", pair.accessToken))
        return host === "business"
            ? zaloError(-124, "Access token is invalid")
            : zaloError(-216, "Access token is invalid")
    const living = pair.accessValid && Date.parse(pair.accessExpiresAt) > context.now().getTime()
    if (living) return null
    return host === "business" ? zaloError(-124, "Access token is invalid") : zaloExpired()
}

/** An API route that reads the token from the `access_token` header. */
export const zaloRoute = (
    method: "GET" | "POST",
    pattern: string,
    work: ZaloWork,
    host: ZaloHost = "openapi",
): SimulationRoute<ZaloStore> => ({
    method,
    pattern,
    access: "token",
    handle: (request, context) => refusal(request, context, host) ?? work(request, context),
})
