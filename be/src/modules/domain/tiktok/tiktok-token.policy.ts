import { createHash } from "node:crypto"
import { Expose, instanceToPlain } from "class-transformer"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { TiktokGrant, TiktokState } from "./tiktok.contracts"
import { tiktokId } from "./tiktok-account.policy"
import { tiktokOauthRefusal } from "./tiktok-answer.policy"
import { sameSecret } from "./tiktok-secret.policy"

const ACCESS_SECONDS = 7200
const REFRESH_SECONDS = 180 * 24 * 60 * 60
const TOKEN_HEX = 40
const LOG_ID_LENGTH = 32

/** One call to an OAuth endpoint whose client was checked. */
interface OauthCall {
    readonly form: URLSearchParams
    readonly context: SimulationContext<TiktokState>
    readonly logId: string
}

/** The token answer in this code's names; each `@Expose` holds the name TikTok's protocol gives the field. */
class TiktokTokenAnswer {
    /** The access token, good for two hours. */
    @Expose({ name: "access_token" })
    readonly accessToken: string

    /** The simulated vendor's own token for a new pair; it is never the sign-in token of this app. */
    @Expose({ name: "refresh_token" })
    readonly renewalToken: string

    constructor(grant: TiktokGrant) {
        this.accessToken = grant.accessToken
        this.renewalToken = grant.renewalToken
    }
}

/** New tokens for what a person allowed; the pair before them stops working at once. */
const issue = (
    { context, logId }: OauthCall,
    grant: Pick<TiktokGrant, "profileId" | "scopes" | "refreshExpiresAt">,
) => {
    const now = context.now().getTime()
    const next: TiktokGrant = {
        ...grant,
        at: new Date(now).toISOString(),
        accessToken: `act.${context.randomHex(TOKEN_HEX)}`,
        accessExpiresAt: new Date(now + ACCESS_SECONDS * 1000).toISOString(),
        accessValid: true,
        renewalToken: `rft.${context.randomHex(TOKEN_HEX)}`,
    }
    context.state.grants = [...context.state.grants.filter((old) => old.profileId !== grant.profileId), next]
    return {
        status: 200,
        headers: { "x-tt-logid": logId },
        json: {
            ...instanceToPlain(new TiktokTokenAnswer(next)),
            expires_in: ACCESS_SECONDS,
            open_id: tiktokId("open", next.profileId, context.shop.id),
            // the lifetime left, since the refresh token keeps its first end
            refresh_expires_in: Math.round((Date.parse(next.refreshExpiresAt) - now) / 1000),
            scope: next.scopes.join(","),
            token_type: "Bearer",
        },
    }
}

// TikTok asks for the hex form of SHA-256 here, not the base64url of RFC 7636
const challengeOf = (verifier: string): string => createHash("sha256").update(verifier).digest("hex")

const exchangeCode = (call: OauthCall): SimulationResponse => {
    const { form, context, logId } = call
    const found = context.state.codes.find((candidate) => candidate.code === form.get("code"))
    if (
        !found ||
        Date.parse(found.expiresAt) <= context.now().getTime() ||
        found.redirectUri !== form.get("redirect_uri")
    )
        return tiktokOauthRefusal("invalid_grant", "Authorization code is invalid or expired.", logId)
    if (found.codeChallenge !== null && challengeOf(form.get("code_verifier") ?? "") !== found.codeChallenge)
        return tiktokOauthRefusal("invalid_grant", "Code verifier does not match the code challenge.", logId)
    context.state.codes = context.state.codes.filter((candidate) => candidate !== found)
    const refreshExpiresAt = new Date(context.now().getTime() + REFRESH_SECONDS * 1000).toISOString()
    return issue(call, { profileId: found.profileId, scopes: found.scopes, refreshExpiresAt })
}

const refresh = (call: OauthCall): SimulationResponse => {
    const { form, context, logId } = call
    const grant = context.state.grants.find((candidate) =>
        sameSecret(form.get("refresh_token") ?? "", candidate.renewalToken),
    )
    if (!grant || Date.parse(grant.refreshExpiresAt) <= context.now().getTime())
        return tiktokOauthRefusal("invalid_grant", "Refresh token is invalid or expired.", logId)
    return issue(call, grant)
}

const token = (call: OauthCall): SimulationResponse => {
    const grantType = call.form.get("grant_type")
    if (grantType === "authorization_code") return exchangeCode(call)
    if (grantType === "refresh_token") return refresh(call)
    return tiktokOauthRefusal("unsupported_grant_type", "The grant type is not supported.", call.logId)
}

const revoke = ({ form, context, logId }: OauthCall): SimulationResponse => {
    const grant = context.state.grants.find((candidate) => sameSecret(form.get("token") ?? "", candidate.accessToken))
    // guess: the answer to an unknown token is not documented
    if (!grant) return tiktokOauthRefusal("invalid_grant", "The token is invalid.", logId)
    context.state.grants = context.state.grants.filter((candidate) => candidate !== grant)
    return { status: 200, headers: { "x-tt-logid": logId }, body: "" }
}

/** An OAuth endpoint: a form body with the client's key and secret. */
const oauth = (pattern: string, work: (call: OauthCall) => SimulationResponse): SimulationRoute<TiktokState> => ({
    method: "POST",
    pattern,
    access: "open",
    handle: (request: SimulationRequest, context) => {
        const logId = context.randomHex(LOG_ID_LENGTH)
        const form = new URLSearchParams(request.rawBody.toString("utf8"))
        const { clientKey, clientSecret } = context.settings.values
        if (
            !sameSecret(form.get("client_key") ?? "", clientKey ?? "") ||
            !sameSecret(form.get("client_secret") ?? "", clientSecret ?? "")
        )
            return tiktokOauthRefusal("invalid_client", "Client key or secret is incorrect.", logId, 401)
        return work({ form, context, logId })
    },
})

/** The token endpoints of `open.tiktokapis.com`. */
export const TIKTOK_TOKEN_ROUTES: ReadonlyArray<SimulationRoute<TiktokState>> = [
    oauth("/v2/oauth/token", token),
    oauth("/v2/oauth/revoke", revoke),
]
