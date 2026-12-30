import { bearerToken, matchesSecret } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { HaravanStore } from "./haravan.contracts"
import { haravanError, haravanNotFound, haravanUnauthorized } from "./haravan-answer.policy"
import { takeCall } from "./haravan-bucket.policy"
import { listed, matching, picked, type HaravanRecord } from "./haravan-list.policy"

/** The work of one call whose token was accepted. */
export type HaravanWork = (
    request: SimulationRequest,
    context: SimulationContext<HaravanStore>,
) => SimulationResponse | Promise<SimulationResponse>

/** The test of one scope. */
export type HaravanPermit = (scope: string) => boolean

/** What a token may do: everything for the store's own private token, its scopes for an app; null when it is none. */
export const permitOf = (token: string, context: SimulationContext<HaravanStore>): HaravanPermit | null => {
    if (matchesSecret(token, context.settings.values.accessToken ?? "")) return () => true
    const grant = context.state.grants.find((candidate) => matchesSecret(token, candidate.token))
    if (!grant || Date.parse(grant.expiresAt) <= context.now().getTime()) return null
    return (scope) => grant.scopes.includes(scope)
}

/** A call with the rate limit header on it. */
const limited = async (
    request: SimulationRequest,
    context: SimulationContext<HaravanStore>,
    work: HaravanWork,
): Promise<SimulationResponse> => {
    const take = takeCall(context.state.bucket, context.now().getTime())
    const response = take.isTaken ? await work(request, context) : haravanError(429, "Too many requests")
    return {
        ...response,
        headers: {
            ...response.headers,
            ...(take.isTaken ? {} : { "retry-after": "2.0" }),
            "x-haravan-api-call-limit": take.header,
        },
    }
}

/** A call that needs a token with `scope`, counted against the bucket of the shop. */
export const haravanRoute = (
    method: SimulationRoute<HaravanStore>["method"],
    pattern: string,
    scope: string,
    work: HaravanWork,
): SimulationRoute<HaravanStore> => ({
    method,
    pattern,
    access: "token",
    handle: (request, context) => {
        const permit = permitOf(bearerToken(request.headers.authorization), context)
        if (permit === null) return haravanUnauthorized()
        if (!permit(scope)) return haravanError(403, `This token lacks the scope ${scope}`)
        return limited(request, context, work)
    },
})

/** One resource a shop lists. */
export interface HaravanCollection<T extends HaravanRecord> {
    /** The member a list answers under, which is the path's name too. */
    readonly plural: string
    /** The member one record answers under. */
    readonly singular: string
    /** The scope that reads it. */
    readonly scope: string
    /** Every record of it. */
    readonly all: (state: HaravanStore) => ReadonlyArray<T>
    /** The records a query's own filters leave. */
    readonly filtered: (records: ReadonlyArray<T>, query: URLSearchParams) => ReadonlyArray<T>
}

/** The list, the count and the one-record call of a resource; `count.json` stands before the path of one record. */
export const haravanCollection = <T extends HaravanRecord>({
    plural,
    singular,
    scope,
    all,
    filtered,
}: HaravanCollection<T>): ReadonlyArray<SimulationRoute<HaravanStore>> => [
    haravanRoute("GET", `/com/${plural}.json`, scope, ({ query }, { state }) => ({
        status: 200,
        json: { [plural]: listed(filtered(all(state), query), query) },
    })),
    haravanRoute("GET", `/com/${plural}/count.json`, scope, ({ query }, { state }) => ({
        status: 200,
        json: { count: matching(filtered(all(state), query), query).length },
    })),
    haravanRoute("GET", `/com/${plural}/:id`, scope, ({ params, query }, { state }) => {
        const id = Number((params.id ?? "").replace(/\.json$/, ""))
        const record = all(state).find((candidate) => candidate.id === id)
        return record ? { status: 200, json: { [singular]: picked(record, query) } } : haravanNotFound()
    }),
]
