import type {
    SimulationContext,
    SimulationProfile,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleState, GoogleToken } from "./google.contracts"
import { googleForbidden, googleUnauthorized } from "./google-answer.policy"
import { sameSecret } from "./google-secret.policy"

/** Who makes an API call: the person who allowed the app and what they allowed. */
export interface GoogleCaller {
    /** The person. */
    readonly profile: SimulationProfile
    /** The scopes of the grant behind the token. */
    readonly scopes: ReadonlyArray<string>
    /** The client the grant belongs to. */
    readonly clientId: string
    /** The token the call carried. */
    readonly token: GoogleToken
}

/** The access token of a call, from the header or the query. */
export const bearerOf = (request: SimulationRequest): string => {
    const header = request.headers.authorization ?? ""
    return header.startsWith("Bearer ")
        ? header.slice("Bearer ".length).trim()
        : (request.query.get("access_token") ?? "")
}

/** The caller behind an access token, or null when the token is unknown, revoked or too old. */
export const callerOf = (accessToken: string, context: SimulationContext<GoogleState>): GoogleCaller | null => {
    const token = context.state.tokens.find((candidate) => sameSecret(accessToken, candidate.token))
    if (!token?.valid || Date.parse(token.expiresAt) <= context.now().getTime()) return null
    const grant = context.state.grants.find((candidate) => candidate.id === token.grantId)
    const profile = context.profiles.find((candidate) => candidate.id === grant?.profileId)
    if (!grant || grant.revoked || !profile) return null
    return { profile, scopes: grant.scopes, clientId: grant.clientId, token }
}

/** The work of one API call of a signed-in caller. */
export type GoogleWork = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
    caller: GoogleCaller,
) => SimulationResponse

/** An API route: 401 without a living token, 403 unless one of `scopes` was allowed. */
export const googleRoute = (
    method: SimulationRoute<GoogleState>["method"],
    pattern: string,
    scopes: ReadonlyArray<string>,
    work: GoogleWork,
): SimulationRoute<GoogleState> => ({
    method,
    pattern,
    access: "token",
    handle: (request, context) => {
        const caller = callerOf(bearerOf(request), context)
        if (!caller) return googleUnauthorized()
        if (!scopes.some((scope) => caller.scopes.includes(scope))) return googleForbidden()
        return work(request, context, caller)
    },
})
