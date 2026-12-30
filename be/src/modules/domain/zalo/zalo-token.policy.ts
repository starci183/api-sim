import { Expose, instanceToPlain } from "class-transformer"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { ZaloTokenPair } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloOauthError } from "./zalo-answer.policy"
import { challengeOf } from "./zalo-secret.policy"

const ACCESS_SECONDS = 90_000
// three months
const REFRESH_SECONDS = 90 * 24 * 60 * 60
const TOKEN_HEX = 64

/** The token answer in this code's names; each `@Expose` holds the name Zalo's protocol gives the field. */
class ZaloTokenAnswer {
    /** The access token, good for twenty-five hours. */
    @Expose({ name: "access_token" })
    readonly accessToken: string

    /** The simulated vendor's own token, under the name its protocol gives it; it is never the simulator's sign-in token. */
    @Expose({ name: "refresh_token" })
    readonly renewalToken: string

    constructor(pair: ZaloTokenPair) {
        this.accessToken = pair.accessToken
        this.renewalToken = pair.renewalToken
    }
}

/** A new pair; the one before it stops working at once. */
const issue = (context: SimulationContext<ZaloStore>): SimulationResponse => {
    const now = context.now().getTime()
    const pair: ZaloTokenPair = {
        accessToken: `sim_za_${context.randomHex(TOKEN_HEX)}`,
        accessExpiresAt: new Date(now + ACCESS_SECONDS * 1000).toISOString(),
        accessValid: true,
        renewalToken: `sim_zr_${context.randomHex(TOKEN_HEX)}`,
        refreshExpiresAt: new Date(now + REFRESH_SECONDS * 1000).toISOString(),
    }
    context.state.tokens = pair
    return {
        status: 200,
        json: {
            ...instanceToPlain(new ZaloTokenAnswer(pair)),
            expires_in: String(ACCESS_SECONDS),
        },
    }
}

// guess: the numbers of the OAuth errors are not listed in the documents
const badCode = (): SimulationResponse => zaloOauthError(-14019, "Invalid authorization code")

const exchange = (form: URLSearchParams, context: SimulationContext<ZaloStore>): SimulationResponse => {
    const found = context.state.codes.find((candidate) => candidate.code === form.get("code"))
    if (!found || Date.parse(found.expiresAt) <= context.now().getTime()) return badCode()
    if (found.codeChallenge !== null && challengeOf(form.get("code_verifier") ?? "") !== found.codeChallenge)
        return zaloOauthError(-14008, "Invalid code verifier")
    context.state.codes = context.state.codes.filter((candidate) => candidate !== found)
    return issue(context)
}

const refresh = (form: URLSearchParams, context: SimulationContext<ZaloStore>): SimulationResponse => {
    const pair = context.state.tokens
    const living = pair !== null && Date.parse(pair.refreshExpiresAt) > context.now().getTime()
    if (!living || !matchesSecret(form.get("refresh_token") ?? "", pair.renewalToken))
        return zaloOauthError(-14014, "Invalid refresh token")
    return issue(context)
}

const token = (request: SimulationRequest, context: SimulationContext<ZaloStore>): SimulationResponse => {
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const { values } = context.settings
    if (!matchesSecret(form.get("app_id") ?? "", values.appId ?? "")) return zaloOauthError(-14002, "Invalid app id")
    if (!matchesSecret(request.headers.secret_key ?? "", values.appSecret ?? ""))
        return zaloOauthError(-14004, "Invalid secret key")
    const grantType = form.get("grant_type")
    if (grantType === "authorization_code") return exchange(form, context)
    if (grantType === "refresh_token") return refresh(form, context)
    return zaloOauthError(-14003, "Invalid grant type")
}

/** The token exchange and refresh of `oauth.zaloapp.com`. */
export const ZALO_TOKEN_ROUTE: SimulationRoute<ZaloStore> = {
    method: "POST",
    pattern: "/v4/oa/access_token",
    access: "open",
    handle: token,
}
