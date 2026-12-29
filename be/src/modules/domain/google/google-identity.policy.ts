import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleOauthError, googleOk } from "./google-answer.policy"
import { googleClaims } from "./google-id-token.policy"
import { bearerOf, callerOf, googleRoute } from "./google-route.policy"
import { googleSubject } from "./google-secret.policy"
import { GOOGLE_SCOPES } from "./google.templates"

const tokeninfo = (request: SimulationRequest, context: SimulationContext<GoogleState>): SimulationResponse => {
    const caller = callerOf(bearerOf(request), context)
    if (!caller) return googleOauthError("invalid_token", "Invalid Value")
    const expires = Date.parse(caller.token.expiresAt)
    const claims = googleClaims(caller.profile, caller.scopes)
    return googleOk({
        azp: caller.clientId,
        aud: caller.clientId,
        sub: googleSubject(caller.profile.id),
        scope: caller.scopes.join(" "),
        exp: String(Math.floor(expires / 1000)),
        expires_in: String(Math.floor((expires - context.now().getTime()) / 1000)),
        ...(claims.email === undefined ? {} : { email: claims.email, email_verified: "true" }),
    })
}

const info = (pattern: string): SimulationRoute<GoogleState> => ({
    method: "GET",
    pattern,
    access: "token",
    handle: tokeninfo,
})

const userinfo = (pattern: string): SimulationRoute<GoogleState> =>
    googleRoute("GET", pattern, GOOGLE_SCOPES.identity, (_request, _context, caller) =>
        googleOk(googleClaims(caller.profile, caller.scopes)),
    )

/** Who a token belongs to: tokeninfo and userinfo. */
export const GOOGLE_IDENTITY_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    info("/oauth2/v3/tokeninfo"),
    info("/tokeninfo"),
    userinfo("/oauth2/v3/userinfo"),
    userinfo("/v1/userinfo"),
]
