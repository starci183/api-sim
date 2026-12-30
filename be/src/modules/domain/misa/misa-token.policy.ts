import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { MisaStore, MisaToken } from "./misa.contracts"
import { misaBadParam, misaError, misaExpired, misaOk } from "./misa-answer.policy"
import { misaTime } from "./misa-format.policy"
import { misaTokenSchema, type MisaReader } from "./misa.schema"

const LIFETIME_MS = 24 * 60 * 60 * 1000
const MINUTE_MS = 60_000
const TOKEN_HEX = 64
const KEPT_TOKENS = 20
const TOKEN_CALLS = 10

/** The documented calls a minute, by token. */
export const MISA_LIMITS = { heavy: 200, delete: 100 } as const

/** The work of one call with a living token. */
export type MisaWork<T> = (body: T, context: SimulationContext<MisaStore>, token: MisaToken) => SimulationResponse

/** A body the schema accepted. */
interface ReadValue<T> {
    /** The body as the schema reads it. */
    readonly value: T
}

/** The body of a call as `schema` reads it, or the refusal to answer with. */
const readBody = <T>(request: SimulationRequest, schema: MisaReader<T>): ReadValue<T> | SimulationResponse => {
    let raw: unknown
    try {
        raw = JSON.parse(request.rawBody.toString("utf8"))
    } catch (error) {
        return misaBadParam(`The body is not JSON: ${String(error)}`)
    }
    const result = schema.safeParse(raw)
    if (result.success) return { value: result.data }
    const [issue] = result.error.issues
    return misaBadParam(`${issue?.path.join(".") ?? ""}: ${issue?.message ?? "wrong"}`)
}

/** Counts a call against its limit of the last minute; the refusal once it is spent. */
const overLimit = (context: SimulationContext<MisaStore>, key: string, most: number): SimulationResponse | null => {
    const now = context.now().getTime()
    const recent = (context.state.recentCalls[key] ?? []).filter((at) => at <= now && now - at < MINUTE_MS)
    const oldest = recent[0]
    if (recent.length >= most && oldest !== undefined) {
        context.state.recentCalls[key] = recent
        return misaError("TooManyRequests", "Too many requests.", 429, {
            DescriptionErrorCode: `At most ${most} calls in 60 seconds.`,
            RetryAt: misaTime(new Date(oldest + MINUTE_MS).toISOString()),
        })
    }
    context.state.recentCalls[key] = [...recent, now]
    return null
}

const appRefusal = (request: SimulationRequest, context: SimulationContext<MisaStore>): SimulationResponse | null => {
    if (!matchesSecret(request.headers.clientid ?? "", context.settings.values.clientId ?? ""))
        return misaError("InvalidAppID", "The ClientID is not known.")
    return context.state.connected ? null : misaError("AppIDDisconnect", "The connection of this app was cut.")
}

/** An API route that wants `ClientID` and a living `X-MISA-AccessToken`. */
export const misaRoute = <T>(
    method: "POST" | "DELETE",
    path: string,
    schema: MisaReader<T>,
    most: number,
    work: MisaWork<T>,
): SimulationRoute<MisaStore> => ({
    method,
    pattern: `/apis/amiskt/v1/${path}`,
    access: "token",
    handle: (request, context) => {
        const refused = appRefusal(request, context)
        if (refused) return refused
        const given = request.headers["x-misa-accesstoken"] ?? ""
        const token = context.state.tokens.find((each) => matchesSecret(given, each.accessToken))
        if (!token) return misaError("InvalidAccessToken", "The access token is not valid.", 401)
        if (!token.valid || Date.parse(token.expiresAt) <= context.now().getTime()) return misaExpired()
        const limited = overLimit(context, `${path}:${token.accessToken}`, most)
        if (limited) return limited
        const read = readBody(request, schema)
        return "value" in read ? work(read.value, context, token) : read
    },
})

/** `POST /apis/amiskt/v1/token`: the access code of a customer buys a token for a day. */
export const MISA_TOKEN_ROUTE: SimulationRoute<MisaStore> = {
    method: "POST",
    pattern: "/apis/amiskt/v1/token",
    access: "open",
    handle: (request, context) => {
        const refused = appRefusal(request, context)
        if (refused) return refused
        const limited = overLimit(context, "token", TOKEN_CALLS)
        if (limited) return limited
        const read = readBody(request, misaTokenSchema)
        if (!("value" in read)) return read
        // guess: the code MISA answers a wrong access code with is not documented
        if (!matchesSecret(read.value.access_code, context.settings.values.accessCode ?? ""))
            return misaBadParam("access_code is not valid.")
        const token: MisaToken = {
            accessToken: `sim_mt_${context.randomHex(TOKEN_HEX)}`,
            expiresAt: new Date(context.now().getTime() + LIFETIME_MS).toISOString(),
            orgCompanyCode: read.value.org_company_code,
            valid: true,
        }
        context.state.tokens = [...context.state.tokens, token].slice(-KEPT_TOKENS)
        return misaOk({ access_token: token.accessToken, expired_time: misaTime(token.expiresAt) })
    },
}
