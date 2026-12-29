import { timingSafeEqual } from "node:crypto"
import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { readXml, writeXml, xmlText } from "@modules/platform/xml"
import type { BookingStore } from "./booking-store.contracts"
import { bookingJson } from "./booking-body.policy"

const PATH = "/token-based-authentication/exchange"
const HOUR_MS = 3_600_000
const CALLS_PER_HOUR = 30
const SIGNATURE_HEX = 64
const BODY_MAX = 4096

/** The id and secret a token call carries, in JSON or in XML. */
export interface BookingCredentials {
    /** The client id, or an empty text. */
    readonly clientId: string
    /** The client secret, or an empty text. */
    readonly clientSecret: string
}

/** A wrong body carries empty texts. */
export const bookingCredentials = ({ headers, rawBody }: SimulationRequest): BookingCredentials => {
    const empty = { clientId: "", clientSecret: "" }
    if (rawBody.length > BODY_MAX) return empty
    if ((headers["content-type"] ?? "").includes("xml")) {
        const read = readXml(rawBody)
        return read.ok
            ? { clientId: xmlText(read.root, "client_id"), clientSecret: xmlText(read.root, "client_secret") }
            : empty
    }
    const body = bookingJson(rawBody, BODY_MAX)
    return isRecord(body) ? { clientId: textIn(body.client_id), clientSecret: textIn(body.client_secret) } : empty
}

const textIn = (value: unknown): string => (typeof value === "string" ? value : "")

/** Whether a given text is a held one, in constant time; nothing matches an empty one. */
export const matchesBookingSecret = (given: string, held: string): boolean => {
    const left = Buffer.from(given)
    const right = Buffer.from(held)
    return right.length > 0 && left.length === right.length && timingSafeEqual(left, right)
}

const encoded = (value: object): string => Buffer.from(JSON.stringify(value)).toString("base64url")

/** A token in the shape of Booking.com's JWT; its signature is not a real one and no keys are published. */
const jwtOf = (context: SimulationContext<BookingStore>): string => {
    const seconds = Math.floor(context.now().getTime() / 1000)
    const claims = {
        sub: context.settings.values.clientId,
        aud: "connectivity",
        iss: "urn://connectivity-modern-auth/v1",
        iat: seconds,
        exp: seconds + HOUR_MS / 1000,
        jti: context.randomHex(16),
        client_id: context.settings.values.clientId,
        test: true,
    }
    const head = encoded({ alg: "RS256", typ: "JWT" })
    return `${head}.${encoded(claims)}.sim_bk_${context.randomHex(SIGNATURE_HEX)}`
}

const refused = (status: number, error: string, message: string, at: Date): SimulationResponse => ({
    status,
    json: { ruid: `SIMRUID${at.getTime()}`, status: String(status), error, message },
})

/** True when the hour's calls are used up; else the call is counted. */
const isOverRate = (context: SimulationContext<BookingStore>): boolean => {
    const now = context.now().getTime()
    const recent = context.state.tokenCalls.filter((at) => now - Date.parse(at) < HOUR_MS)
    context.state.tokenCalls = recent
    if (recent.length >= CALLS_PER_HOUR) return true
    recent.push(context.now().toISOString())
    return false
}

const answerOf = (request: SimulationRequest, jwt: string, ruid: string): SimulationResponse => {
    if (!(request.headers["content-type"] ?? "").includes("xml")) return { status: 200, json: { jwt, ruid } }
    const children = [
        { name: "jwt", text: jwt },
        { name: "ruid", text: ruid },
    ]
    return {
        status: 200,
        headers: { "content-type": "application/xml; charset=utf-8" },
        body: writeXml({ name: "response", children }),
    }
}

const exchange = (request: SimulationRequest, context: SimulationContext<BookingStore>): SimulationResponse => {
    const at = context.now()
    const type = request.headers["content-type"] ?? ""
    if (!type.includes("json") && !type.includes("xml"))
        return refused(415, "Unsupported Media Type", "Content-Type must be application/json or application/xml.", at)
    const { clientId, clientSecret } = bookingCredentials(request)
    if (clientId === "" || clientSecret === "")
        return refused(400, "Bad Request", "client_id and client_secret parameters should exist.", at)
    const { values } = context.settings
    const isKnown = matchesBookingSecret(clientId, values.clientId ?? "")
    if (!isKnown || !matchesBookingSecret(clientSecret, values.clientSecret ?? ""))
        return refused(401, "Unauthorized", "Invalid or revoked client_id/client_secret.", at)
    // guess: the body of the answer over the rate is not documented
    if (isOverRate(context)) return refused(429, "Too Many Requests", "At most 30 tokens per hour.", at)
    const jwt = jwtOf(context)
    const living = context.state.tokens.filter((token) => Date.parse(token.expiresAt) > at.getTime())
    context.state.tokens = [...living, { jwt, expiresAt: new Date(at.getTime() + HOUR_MS).toISOString() }]
    return answerOf(request, jwt, `SIMRUID${at.getTime()}`)
}

const wrongMethod = (): SimulationResponse => ({ status: 405, headers: { allow: "POST" } })

/** The token exchange of `connectivity-authentication.booking.com`; only POST is taken. */
export const BOOKING_TOKEN_ROUTES: ReadonlyArray<SimulationRoute<BookingStore>> = [
    { method: "POST", pattern: PATH, access: "open", handle: exchange },
    { method: "GET", pattern: PATH, access: "open", handle: wrongMethod },
    { method: "PUT", pattern: PATH, access: "open", handle: wrongMethod },
]

/** The JWTs in a text, for the log to mask: no field name marks them. */
export const bookingSecretsIn = (text: string): ReadonlyArray<string> =>
    text.split(/[^\w.-]+/).filter((part) => part.includes(".sim_bk_") && part.split(".").length === 3)
