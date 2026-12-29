import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { TiktokGrant, TiktokState } from "./tiktok.contracts"
import { tiktokRefusal, tiktokTokenInvalid } from "./tiktok-answer.policy"
import { sameSecret } from "./tiktok-secret.policy"

const LOG_ID_LENGTH = 32

/** What a handler of a signed-in call works with. */
export interface TiktokCall {
    /** The call. */
    readonly request: SimulationRequest
    /** The vendor's context. */
    readonly context: SimulationContext<TiktokState>
    /** What the person behind the token allowed. */
    readonly grant: TiktokGrant
    /** The `log_id` of this answer. */
    readonly logId: string
}

/** One route behind an access token. */
export interface TiktokRouteSpec {
    /** The HTTP method. */
    readonly method: "GET" | "POST"
    /** The vendor's path. */
    readonly pattern: string
    /** Any one of these scopes opens the route; none needed when empty. */
    readonly scopes: ReadonlyArray<string>
    /** The work of the route. */
    handle(call: TiktokCall): SimulationResponse
}

/** A route that answers only a valid bearer token with one of the scopes. */
export const tiktokRoute = ({ method, pattern, scopes, handle }: TiktokRouteSpec): SimulationRoute<TiktokState> => ({
    method,
    pattern,
    access: "token",
    handle: (request, context) => {
        const logId = context.randomHex(LOG_ID_LENGTH)
        const now = context.now().getTime()
        const grant = context.state.grants.find((candidate) =>
            sameSecret(request.headers.authorization ?? "", `Bearer ${candidate.accessToken}`),
        )
        if (!grant || !grant.accessValid || Date.parse(grant.accessExpiresAt) <= now) return tiktokTokenInvalid(logId)
        if (scopes.length > 0 && !scopes.some((scope) => grant.scopes.includes(scope)))
            return tiktokRefusal(401, "scope_not_authorized", "The user did not authorize the required scope", logId)
        return handle({ request, context, grant, logId })
    },
})
