import { Expose, instanceToPlain } from "class-transformer"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleCode, GoogleGrant, GoogleState } from "./google.contracts"
import { googleOauthError, googleOk } from "./google-answer.policy"
import { googleIdToken } from "./google-id-token.policy"
import { sameSecret, sha256Url } from "./google-secret.policy"

const ACCESS_SECONDS = 3600
const TOKEN_HEX = 48
const ID_HEX = 24

/** One call to the token endpoint whose client was checked. */
interface TokenCall {
    readonly form: URLSearchParams
    readonly context: SimulationContext<GoogleState>
}

const invalidGrant = (): SimulationResponse => googleOauthError("invalid_grant", "Bad Request")

/** The part of a token answer that offline access adds. */
class GoogleRenewalAnswer {
    /** The simulated vendor's own token, under the name its protocol gives it; it is never the simulator's sign-in token. */
    @Expose({ name: "refresh_token" })
    readonly renewalToken: string

    constructor(renewalToken: string) {
        this.renewalToken = renewalToken
    }
}

/** A new access token of a grant. */
const access = (context: SimulationContext<GoogleState>, grant: GoogleGrant) => {
    const token = `ya29.sim_${context.randomHex(TOKEN_HEX)}`
    const expiresAt = new Date(context.now().getTime() + ACCESS_SECONDS * 1000).toISOString()
    context.state.tokens.push({ token, grantId: grant.id, expiresAt, valid: true })
    return {
        access_token: token,
        expires_in: ACCESS_SECONDS - 1,
        scope: grant.scopes.join(" "),
        token_type: "Bearer",
    }
}

const verified = (code: GoogleCode, verifier: string | null): boolean => {
    if (code.codeChallenge === null) return true
    if (verifier === null) return false
    const expected = code.codeChallenge
    return expected.startsWith("plain:") ? expected === `plain:${verifier}` : expected === sha256Url(verifier)
}

const exchange = ({ form, context }: TokenCall): SimulationResponse => {
    const { state } = context
    const code = state.codes.find((candidate) => candidate.code === form.get("code"))
    if (!code || Date.parse(code.expiresAt) <= context.now().getTime()) return invalidGrant()
    if (code.redirectUri !== form.get("redirect_uri")) return googleOauthError("redirect_uri_mismatch", "Bad Request")
    if (!verified(code, form.get("code_verifier"))) return googleOauthError("invalid_grant", "Invalid code verifier.")
    const profile = context.profiles.find((candidate) => candidate.id === code.profileId)
    if (!profile) return invalidGrant()
    state.codes = state.codes.filter((candidate) => candidate !== code)
    const grant: GoogleGrant = {
        id: context.randomHex(ID_HEX),
        clientId: code.clientId,
        profileId: code.profileId,
        scopes: code.scopes,
        renewalToken: code.offline ? `1//sim_${context.randomHex(TOKEN_HEX)}` : null,
        revoked: false,
    }
    state.grants.push(grant)
    return googleOk({
        ...access(context, grant),
        ...(grant.renewalToken === null ? {} : instanceToPlain(new GoogleRenewalAnswer(grant.renewalToken))),
        ...(code.scopes.includes("openid")
            ? { id_token: googleIdToken(context, profile, code.scopes, code.code) }
            : {}),
    })
}

const refresh = ({ form, context }: TokenCall): SimulationResponse => {
    const given = form.get("refresh_token") ?? ""
    const grant = context.state.grants.find(
        (candidate) => !candidate.revoked && sameSecret(given, candidate.renewalToken ?? ""),
    )
    return grant ? googleOk(access(context, grant)) : invalidGrant()
}

/** The client id and secret of a token call, from the form or a `Basic` header. */
export const clientOf = (request: SimulationRequest): ReadonlyArray<string> => {
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const header = request.headers.authorization ?? ""
    if (!header.startsWith("Basic ")) return [form.get("client_id") ?? "", form.get("client_secret") ?? ""]
    const pair = Buffer.from(header.slice("Basic ".length), "base64").toString("utf8")
    const colon = pair.indexOf(":")
    return [pair.slice(0, colon), pair.slice(colon + 1)]
}

const token = (request: SimulationRequest, context: SimulationContext<GoogleState>): SimulationResponse => {
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const [clientId = "", clientSecret = ""] = clientOf(request)
    const { values } = context.settings
    if (!sameSecret(clientId, values.clientId ?? ""))
        return googleOauthError("invalid_client", "The OAuth client was not found.", 401)
    if (!sameSecret(clientSecret, values.clientSecret ?? ""))
        return googleOauthError("invalid_client", "Unauthorized", 401)
    const grantType = form.get("grant_type")
    if (grantType === "authorization_code") return exchange({ form, context })
    if (grantType === "refresh_token") return refresh({ form, context })
    return googleOauthError("unsupported_grant_type", `Invalid grant_type: ${grantType ?? ""}`)
}

/** The token a revoke call names, in the body or the query. */
export const revokedTokenOf = (request: SimulationRequest): string =>
    new URLSearchParams(request.rawBody.toString("utf8")).get("token") ?? request.query.get("token") ?? ""

/** Ends the grant behind an access or refresh token, and every other grant of that person to this client. */
const revoke = (request: SimulationRequest, context: SimulationContext<GoogleState>): SimulationResponse => {
    const given = revokedTokenOf(request)
    const { grants, tokens } = context.state
    const byAccess = tokens.find((candidate) => candidate.valid && sameSecret(given, candidate.token))
    const found = grants.find(
        (grant) => !grant.revoked && (grant.id === byAccess?.grantId || sameSecret(given, grant.renewalToken ?? "")),
    )
    if (!found) return googleOauthError("invalid_token", "Token expired or revoked")
    for (const grant of grants) {
        if (grant.clientId !== found.clientId || grant.profileId !== found.profileId) continue
        grant.revoked = true
        for (const issued of tokens) if (issued.grantId === grant.id) issued.valid = false
    }
    return googleOk({})
}

const open = (pattern: string, handle: SimulationRoute<GoogleState>["handle"]): SimulationRoute<GoogleState> => ({
    method: "POST",
    pattern,
    access: "open",
    handle,
})

/** The token endpoints of `oauth2.googleapis.com`. */
export const GOOGLE_TOKEN_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    open("/token", token),
    open("/revoke", revoke),
]
