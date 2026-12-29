import { timingSafeEqual } from "node:crypto"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { DynamicsState } from "./dynamics365.contracts"
import { guidOf } from "./dynamics365-value.policy"

const LIFETIME_SECONDS = 3599
const TOKEN_HEX = 64
const KEPT_TOKENS = 50

/** Whether two secrets are the same, in a time that does not tell where they differ. */
export const sameSecret = (given: string, held: string): boolean => {
    const left = Buffer.from(given)
    const right = Buffer.from(held)
    return held !== "" && left.length === right.length && timingSafeEqual(left, right)
}

/** The credentials a token call names. */
export interface DynamicsClient {
    /** The client id. */
    readonly id: string
    /** The client secret. */
    readonly secret: string
}

/** One part of a Basic header, which is form encoded. */
const decoded = (part: string): string => new URLSearchParams(`v=${part}`).get("v") ?? part

/** The client id and secret of a token call: in the form, or in a Basic header. */
export const clientOf = ({ headers, rawBody }: SimulationRequest): DynamicsClient => {
    const form = new URLSearchParams(rawBody.toString("utf8"))
    const basic = /^Basic\s+(\S+)$/i.exec(headers.authorization ?? "")?.[1]
    if (basic === undefined) return { id: form.get("client_id") ?? "", secret: form.get("client_secret") ?? "" }
    const [id = "", ...rest] = Buffer.from(basic, "base64").toString("utf8").split(":")
    return { id: decoded(id), secret: decoded(rest.join(":")) }
}

// the codes other than 70011 are assumed
const refused = (
    context: SimulationContext<DynamicsState>,
    status: number,
    error: string,
    code: number,
    description: string,
): SimulationResponse => ({
    status,
    json: {
        error,
        error_description: `AADSTS${code}: ${description}`,
        error_codes: [code],
        timestamp: context
            .now()
            .toISOString()
            .replace("T", " ")
            .replace(/\.\d{3}Z$/, "Z"),
        trace_id: guidOf(context.randomHex(32)),
        correlation_id: guidOf(context.randomHex(32)),
    },
})

/** The client credentials grant of the identity platform. There is no refresh token. */
const token = (request: SimulationRequest, context: SimulationContext<DynamicsState>): SimulationResponse => {
    const form = new URLSearchParams(request.rawBody.toString("utf8"))
    const { values } = context.settings
    if (request.params.tenant?.toLowerCase() !== values.tenantId?.toLowerCase())
        return refused(context, 400, "invalid_request", 90002, "Tenant not found.")
    if (form.get("grant_type") !== "client_credentials")
        return refused(context, 400, "unsupported_grant_type", 70003, "Only client_credentials is simulated.")
    const client = clientOf(request)
    if (!sameSecret(client.id, values.clientId ?? ""))
        return refused(context, 400, "unauthorized_client", 700016, "Application not found in the directory.")
    if (!sameSecret(client.secret, values.clientSecret ?? ""))
        return refused(context, 401, "invalid_client", 7000215, "Invalid client secret provided.")
    if (!/^https?:\/\/\S+\/\.default$/.test(form.get("scope") ?? ""))
        return refused(context, 400, "invalid_scope", 70011, "The scope is not valid; send <environment>/.default.")
    const now = context.now().getTime()
    const value = `sim_dv_${context.randomHex(TOKEN_HEX)}`
    const living = context.state.tokens.filter(({ expiresAt }) => Date.parse(expiresAt) > now)
    context.state.tokens = [...living, { value, expiresAt: new Date(now + LIFETIME_SECONDS * 1000).toISOString() }]
    context.state.tokens.splice(0, Math.max(0, context.state.tokens.length - KEPT_TOKENS))
    return {
        status: 200,
        headers: { "content-type": "application/json", "cache-control": "no-store" },
        body: JSON.stringify({ token_type: "Bearer", expires_in: LIFETIME_SECONDS, access_token: value }),
    }
}

/** The bearer token of a call, or an empty text. */
export const bearerOf = ({ headers }: SimulationRequest): string =>
    /^Bearer\s+(\S+)$/i.exec(headers.authorization ?? "")?.[1] ?? ""

/** `POST /{tenant}/oauth2/v2.0/token` of `login.microsoftonline.com`. */
export const DYNAMICS_TOKEN_ROUTE: SimulationRoute<DynamicsState> = {
    method: "POST",
    pattern: "/:tenant/oauth2/v2.0/token",
    access: "open",
    handle: token,
}
