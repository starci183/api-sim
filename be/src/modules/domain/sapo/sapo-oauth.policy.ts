import { createHmac } from "node:crypto"
import { Expose, instanceToPlain } from "class-transformer"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { isRecord, readJson } from "@modules/platform/primitives"
import type { SapoSignInRequest, SapoStore } from "./sapo.contracts"
import { sapoError, sapoNotFound } from "./sapo-answer.policy"
import { matchesSecret } from "./sapo-secret.policy"

const CODE_LIFETIME_MS = 10 * 60 * 1000
const TOKEN_HEX = 32
const SIGN_IN_HEX = 24

/** The token answer in this code's names; `@Expose` holds the name the protocol gives the field. */
class SapoTokenAnswer {
    /** The permanent token. */
    @Expose({ name: "access_token" })
    readonly accessToken: string

    constructor(accessToken: string) {
        this.accessToken = accessToken
    }
}

const recordOf = (text: string): Record<string, unknown> => {
    const value = readJson(text)
    return isRecord(value) ? value : {}
}

/** The body of the token call, which may be a form or JSON. */
export const tokenFormOf = (request: SimulationRequest): URLSearchParams => {
    const text = request.rawBody.toString("utf8")
    if (!text.trimStart().startsWith("{")) return new URLSearchParams(text)
    const read = recordOf(text)
    return new URLSearchParams(Object.entries(read).map(([name, value]): [string, string] => [name, String(value)]))
}

/** The `hmac` of a redirect: the other parameters as `key=value`, sorted and joined by `&`, signed with the app secret. */
export const redirectHmac = (params: Readonly<Record<string, string>>, secret: string): string => {
    const text = Object.entries(params)
        .map(([name, value]) => `${name}=${value}`)
        .sort((left, right) => (left < right ? -1 : 1))
        .join("&")
    return createHmac("sha256", secret).update(text).digest("base64")
}

const isWeb = (text: string): boolean => /^https?:\/\//i.test(text) && URL.canParse(text)

/** The base address of the shop, without its scheme: what goes back as `store`. */
const storeAddress = (context: SimulationContext<SapoStore>): string =>
    `${new URL(context.origin).host}/${context.state.alias}`

const authorize = (request: SimulationRequest, context: SimulationContext<SapoStore>): SimulationResponse => {
    const { query, params } = request
    if (params.store !== undefined && params.store !== context.state.alias) return sapoNotFound()
    if (!matchesSecret(query.get("client_id") ?? "", context.settings.values.clientId ?? ""))
        return sapoError(400, "Unknown client_id")
    const redirectUri = query.get("redirect_uri") ?? ""
    if (!isWeb(redirectUri)) return sapoError(400, "redirect_uri must be an http or https address")
    const id = context.randomHex(SIGN_IN_HEX)
    context.state.signInRequests.push({
        id,
        at: context.now().toISOString(),
        clientId: query.get("client_id") ?? "",
        redirectUri,
        scopes: (query.get("scope") ?? "").split(",").filter((scope) => scope !== ""),
        store: storeAddress(context),
    })
    return { status: 302, headers: { location: context.screenUrl(`/sapo/permission?request=${id}`) } }
}

const token = (request: SimulationRequest, context: SimulationContext<SapoStore>): SimulationResponse => {
    const form = tokenFormOf(request)
    const { clientId = "", clientSecret = "" } = context.settings.values
    if (
        !matchesSecret(form.get("client_id") ?? "", clientId) ||
        !matchesSecret(form.get("client_secret") ?? "", clientSecret)
    )
        return sapoError(401, "Unknown client")
    const found = context.state.codes.find((candidate) => candidate.code === form.get("code"))
    if (!found || Date.parse(found.expiresAt) <= context.now().getTime()) return sapoError(400, "Unknown code")
    context.state.codes = context.state.codes.filter((candidate) => candidate !== found)
    const grant = { token: `sim_spt_${context.randomHex(TOKEN_HEX)}`, scopes: found.scopes }
    context.state.grants.push(grant)
    return { status: 200, json: instanceToPlain(new SapoTokenAnswer(grant.token)) }
}

/** The redirect of an allowed request: a code, the shop, the time and, over them, the `hmac`. */
const allowed = (context: SimulationContext<SapoStore>, pending: SapoSignInRequest): Record<string, string> => {
    const code = context.randomHex(TOKEN_HEX)
    const expiresAt = new Date(context.now().getTime() + CODE_LIFETIME_MS).toISOString()
    context.state.codes.push({ code, scopes: pending.scopes, expiresAt })
    const timestamp = String(Math.floor(context.realNow().getTime() / 1000))
    const params = { code, store: pending.store, timestamp }
    return { ...params, hmac: redirectHmac(params, context.settings.values.clientSecret ?? "") }
}

/** Takes the answer of the person at the permission page and gives where the browser goes next. */
export const answerSignIn = (
    context: SimulationContext<SapoStore>,
    requestId: string,
    allow: boolean,
    ticked?: ReadonlyArray<string>,
): string | null => {
    const { signInRequests } = context.state
    const pending = signInRequests.find(({ id }) => id === requestId)
    if (!pending) return null
    context.state.signInRequests = signInRequests.filter(({ id }) => id !== requestId)
    const target = new URL(pending.redirectUri)
    const scopes = pending.scopes.filter((scope) => ticked?.includes(scope) ?? true)
    const answered = allow ? allowed(context, { ...pending, scopes }) : { error: "access_denied" }
    for (const [name, value] of Object.entries(answered)) target.searchParams.set(name, value)
    return target.toString()
}

const open = (
    method: "GET" | "POST",
    pattern: string,
    handle: SimulationRoute<SapoStore>["handle"],
): ReadonlyArray<SimulationRoute<SapoStore>> => [
    { method, pattern: `/admin${pattern}`, access: "open", handle },
    { method, pattern: `/:store/admin${pattern}`, access: "open", handle },
]

/** The two OAuth calls of a store's host. */
export const SAPO_OAUTH_ROUTES: ReadonlyArray<SimulationRoute<SapoStore>> = [
    ...open("GET", "/oauth/authorize", authorize),
    ...open("POST", "/oauth/access_token", token),
]
