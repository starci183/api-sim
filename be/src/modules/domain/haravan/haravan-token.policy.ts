import { createHmac } from "node:crypto"
import { Expose, instanceToPlain } from "class-transformer"
import { bearerToken, matchesSecret } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { HaravanGrant, HaravanStore } from "./haravan.contracts"
import { haravanUnauthorized } from "./haravan-answer.policy"

const ACCESS_SECONDS = 86_400
// with `grant_service` the vendor's own example shows about fifteen years
const SERVICE_SECONDS = 473_040_000
const CODE_LIFETIME_MS = 10 * 60 * 1000
const TOKEN_HEX = 48
const SIGN_IN_HEX = 24

/** The token answer in this code's names; each `@Expose` holds the name the OAuth protocol gives the field. */
class HaravanTokenAnswer {
    /** The access token. */
    @Expose({ name: "access_token" })
    readonly accessToken: string

    /** The refresh token, only with `offline_access`. */
    @Expose({ name: "refresh_token" })
    readonly renewalToken: string | undefined

    constructor(grant: HaravanGrant) {
        this.accessToken = grant.token
        this.renewalToken = grant.refresh ?? undefined
    }
}

const refuse = (error: string): SimulationResponse => ({ status: 400, json: { error } })

const formOf = (request: SimulationRequest): URLSearchParams => new URLSearchParams(request.rawBody.toString("utf8"))

const claims = (context: SimulationContext<HaravanStore>) => ({
    sub: String(context.state.orgId),
    orgid: String(context.state.orgId),
    orgname: context.state.name,
    role: ["admin"],
})

const encoded = (value: object): string => Buffer.from(JSON.stringify(value)).toString("base64url")

/** An identity token signed with the app secret; the real one is signed with a key pair, which is not simulated. */
const identityToken = (context: SimulationContext<HaravanStore>): string => {
    const issuedAt = Math.floor(context.realNow().getTime() / 1000)
    const body = {
        ...claims(context),
        iss: context.origin,
        aud: context.settings.values.appId ?? "",
        iat: issuedAt,
        exp: issuedAt + ACCESS_SECONDS,
    }
    const unsigned = `${encoded({ alg: "HS256", typ: "JWT" })}.${encoded(body)}`
    const signature = createHmac("sha256", context.settings.values.appSecret ?? "")
        .update(unsigned)
        .digest("base64url")
    return `${unsigned}.${signature}`
}

const issue = (context: SimulationContext<HaravanStore>, scopes: ReadonlyArray<string>): SimulationResponse => {
    const seconds = scopes.includes("grant_service") ? SERVICE_SECONDS : ACCESS_SECONDS
    const grant: HaravanGrant = {
        token: `sim_hrv_${context.randomHex(TOKEN_HEX)}`,
        refresh: scopes.includes("offline_access") ? `sim_hrr_${context.randomHex(TOKEN_HEX)}` : null,
        scopes,
        expiresAt: new Date(context.now().getTime() + seconds * 1000).toISOString(),
    }
    context.state.grants.push(grant)
    return {
        status: 200,
        json: {
            ...instanceToPlain(new HaravanTokenAnswer(grant)),
            ...(scopes.includes("openid") ? { id_token: identityToken(context) } : {}),
            token_type: "Bearer",
            expires_in: seconds,
            scope: scopes.join(" "),
        },
    }
}

const exchange = (form: URLSearchParams, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const found = context.state.codes.find((candidate) => candidate.code === form.get("code"))
    const living = found && Date.parse(found.expiresAt) > context.now().getTime()
    if (!found || !living || found.redirectUri !== form.get("redirect_uri")) return refuse("invalid_grant")
    context.state.codes = context.state.codes.filter((candidate) => candidate !== found)
    return issue(context, found.scopes)
}

const refresh = (form: URLSearchParams, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const given = form.get("refresh_token") ?? ""
    const grant = context.state.grants.find((candidate) => matchesSecret(given, candidate.refresh ?? ""))
    if (!grant) return refuse("invalid_grant")
    context.state.grants = context.state.grants.filter((candidate) => candidate !== grant)
    return issue(context, grant.scopes)
}

const isClient = (form: URLSearchParams, context: SimulationContext<HaravanStore>): boolean =>
    matchesSecret(form.get("client_id") ?? "", context.settings.values.appId ?? "") &&
    matchesSecret(form.get("client_secret") ?? "", context.settings.values.appSecret ?? "")

const token = (request: SimulationRequest, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const form = formOf(request)
    if (!isClient(form, context)) return refuse("invalid_client")
    const grantType = form.get("grant_type")
    if (grantType === "authorization_code") return exchange(form, context)
    if (grantType === "refresh_token") return refresh(form, context)
    return refuse("unsupported_grant_type")
}

const revoke = (request: SimulationRequest, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const form = formOf(request)
    if (!isClient(form, context)) return refuse("invalid_client")
    const given = form.get("token") ?? ""
    context.state.grants = context.state.grants.filter(
        (grant) => !matchesSecret(given, grant.token) && !matchesSecret(given, grant.refresh ?? ""),
    )
    return { status: 200, json: {} }
}

const userinfo = (request: SimulationRequest, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const given = bearerToken(request.headers.authorization)
    const grant = context.state.grants.find((candidate) => matchesSecret(given, candidate.token))
    const living = grant && Date.parse(grant.expiresAt) > context.now().getTime()
    return living ? { status: 200, json: claims(context) } : haravanUnauthorized()
}

const isWeb = (text: string): boolean => /^https?:\/\/[^\s]+$/i.test(text) && URL.canParse(text)

/** Opens the permission page of the simulator, which stands for Haravan's sign-in. */
const authorize = (request: SimulationRequest, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const { query } = request
    if (!matchesSecret(query.get("client_id") ?? "", context.settings.values.appId ?? ""))
        return refuse("invalid_client")
    if (!(query.get("response_type") ?? "").split(" ").includes("code")) return refuse("unsupported_response_type")
    const redirectUri = query.get("redirect_uri") ?? ""
    if (!isWeb(redirectUri)) return refuse("invalid_request")
    const id = context.randomHex(SIGN_IN_HEX)
    context.state.signInRequests.push({
        id,
        at: context.now().toISOString(),
        clientId: query.get("client_id") ?? "",
        redirectUri,
        state: query.get("state"),
        scopes: (query.get("scope") ?? "").split(" ").filter((scope) => scope !== ""),
        responseMode: query.get("response_mode") ?? "query",
    })
    return { status: 302, headers: { location: context.screenUrl(`/haravan/permission?request=${id}`) } }
}

/** The scopes asked for that the person left ticked. */
const kept = (asked: ReadonlyArray<string>, ticked: ReadonlyArray<string> | undefined): ReadonlyArray<string> =>
    ticked === undefined ? asked : asked.filter((scope) => ticked.includes(scope))

/** Takes the answer of the person at the permission page and gives where the browser goes next. */
export const answerSignIn = (
    context: SimulationContext<HaravanStore>,
    requestId: string,
    allow: boolean,
    ticked?: ReadonlyArray<string>,
): string | null => {
    const pending = context.state.signInRequests.find((candidate) => candidate.id === requestId)
    if (!pending) return null
    context.state.signInRequests = context.state.signInRequests.filter((candidate) => candidate !== pending)
    const target = new URL(pending.redirectUri)
    if (allow) {
        const code = context.randomHex(TOKEN_HEX)
        const expiresAt = new Date(context.now().getTime() + CODE_LIFETIME_MS).toISOString()
        context.state.codes.push({
            code,
            redirectUri: pending.redirectUri,
            scopes: kept(pending.scopes, ticked),
            expiresAt,
        })
        target.searchParams.set("code", code)
    } else target.searchParams.set("error", "access_denied")
    if (pending.state !== null) target.searchParams.set("state", pending.state)
    return target.toString()
}

/** The sign-in calls of `accounts.haravan.com`. */
export const HARAVAN_ACCOUNT_ROUTES: ReadonlyArray<SimulationRoute<HaravanStore>> = [
    { method: "GET", pattern: "/connect/authorize", access: "open", handle: authorize },
    { method: "POST", pattern: "/connect/token", access: "open", handle: token },
    { method: "GET", pattern: "/connect/userinfo", access: "token", handle: userinfo },
    { method: "POST", pattern: "/connect/revocation", access: "open", handle: revoke },
]
