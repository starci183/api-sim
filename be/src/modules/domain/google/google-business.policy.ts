import type {
    SimulationContext,
    SimulationProfile,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleHeldLocation, GoogleLocation, GoogleState } from "./google.contracts"
import { googleStatus } from "./google-answer.policy"
import { bearerOf, callerOf, type GoogleCaller, type GoogleWork } from "./google-route.policy"
import { googleSubject } from "./google-secret.policy"

/** The calls a minute the limits page gives each API it names; it does not name the reviews of version 4. */
export const GOOGLE_BUSINESS_QUOTA = 300

const MINUTE_MS = 60_000

const BUSINESS_PATH = /^\/(?:v1|v4)\/(?:accounts|locations)(?:[/:]|$)/

/** Whether a path is one of the Business Profile APIs. */
export const isBusinessPath = (path: string): boolean => BUSINESS_PATH.test(path)

/** The Business Profile account of a person: everybody has their personal one. */
export const businessAccountOf = (profileId: SimulationProfile["id"]): string => googleSubject(profileId)

/** The 400 of a call whose parameters or body do not fit; `message` says which. */
export const businessInvalid = (message: string): SimulationResponse => googleStatus(400, message)

/** The 401 of a token that is missing, unknown, revoked or too old. */
export const businessUnauthorized = (): SimulationResponse => googleStatus(401, "Invalid authentication credentials.")

/** The 403 of an account or a location that is not the caller's, whether it exists or not (google.aip.dev/193). */
export const businessForbidden = (): SimulationResponse => googleStatus(403, "The caller does not have permission.")

/** The 404 of a thing the caller could read if it were there. */
export const businessNotFound = (): SimulationResponse => googleStatus(404, "Requested entity was not found.")

/** Counts one call; false when the minute of this API is used up. A refused call is not counted. */
const withinQuota = (context: SimulationContext<GoogleState>, service: string): boolean => {
    const { state } = context
    const minute = Math.floor(context.now().getTime() / MINUTE_MS)
    const running = state.quotas.find((quota) => quota.service === service && quota.minute === minute)
    if (!running) {
        const others = state.quotas.filter((quota) => quota.service !== service)
        state.quotas = [...others, { service, minute, calls: 1 }]
        return true
    }
    if (running.calls >= GOOGLE_BUSINESS_QUOTA) return false
    running.calls += 1
    return true
}

/** The method, path and scopes of a Business Profile call. */
export interface GoogleBusinessCall {
    /** The HTTP method. */
    readonly method: SimulationRoute<GoogleState>["method"]
    /** The path of the real API. */
    readonly pattern: string
    /** Any one of these lets the call through. */
    readonly scopes: ReadonlyArray<string>
    /** The real host whose quota the call uses; absent for an API without a published one. */
    readonly quotaOf?: string
}

/** A route of a Business Profile API: 401, 403 without a scope, then 429 once the minute is used up. */
export const businessRoute = (call: GoogleBusinessCall, work: GoogleWork): SimulationRoute<GoogleState> => ({
    method: call.method,
    pattern: call.pattern,
    access: "token",
    handle: (request, context) => {
        const caller = callerOf(bearerOf(request), context)
        if (!caller) return businessUnauthorized()
        if (!call.scopes.some((scope) => caller.scopes.includes(scope))) return businessForbidden()
        if (call.quotaOf !== undefined && !withinQuota(context, call.quotaOf))
            return googleStatus(429, "Too Many Requests")
        return work(request, context, caller)
    },
})

/** The account behind a token: the only one its call lists and the only one it may name. */
export const accountOf = (caller: GoogleCaller): string => businessAccountOf(caller.profile.id)

/** A location named after its own account, or after this one when it belongs to nobody in particular. */
export const heldLocation = (location: GoogleLocation, profileId: SimulationProfile["id"]): GoogleHeldLocation => ({
    ...location,
    profileId: location.profileId ?? profileId,
})

/** The locations behind a token. Every call finds its location here, so this alone decides what a caller sees. */
export const locationsOf = (
    context: SimulationContext<GoogleState>,
    caller: GoogleCaller,
): ReadonlyArray<GoogleHeldLocation> =>
    context.state.locations
        .map((location) => heldLocation(location, caller.profile.id))
        .filter((location) => location.profileId === caller.profile.id)

/** The sizes a list accepts. */
interface PageSizes {
    /** The size when the call names none. */
    readonly usual: number
    /** The largest page; a larger wish gets this one. */
    readonly most: number
}

/** How many entries a page gets; 0 and nothing mean the usual size, and null stands for a wish that is no size. */
export const pageSizeOf = (asked: string | null, { usual, most }: PageSizes): number | null => {
    if (asked === null) return usual
    if (!/^\d+$/.test(asked)) return null
    return Math.min(Number(asked), most) || usual
}
