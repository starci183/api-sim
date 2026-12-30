import { listed, matching, picked, type SapoRecord } from "./sapo-list.policy"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { SapoStore } from "./sapo.contracts"
import { sapoError, sapoNotFound, sapoUnauthorized } from "./sapo-answer.policy"
import { accessTokenOf, basicOf } from "./sapo-secret.policy"

/** Who makes a call: the store's private app, or an app that was given a token. */
export interface SapoCaller {
    /** Which kind of app. */
    readonly owner: "private" | "app"
    /** What it may do. */
    readonly scopes: ReadonlyArray<string> | "all"
}

/** The work of one call whose credentials were accepted. */
export type SapoWork = (
    request: SimulationRequest,
    context: SimulationContext<SapoStore>,
    caller: SapoCaller,
) => SimulationResponse | Promise<SimulationResponse>

/** The caller of a request: Basic with the private key and secret, or a given token; null for neither. */
export const callerOf = (request: SimulationRequest, context: SimulationContext<SapoStore>): SapoCaller | null => {
    const [key, secret] = basicOf(request.headers.authorization)
    const { apiKey = "", apiSecret = "" } = context.settings.values
    if (matchesSecret(key, apiKey) && matchesSecret(secret, apiSecret)) return { owner: "private", scopes: "all" }
    const token = accessTokenOf(request.headers)
    const grant = context.state.grants.find((candidate) => matchesSecret(token, candidate.token))
    return grant ? { owner: "app", scopes: grant.scopes } : null
}

/** A scope is met by itself, and `read_x` also by `write_x`; an empty scope asks for nothing. */
const allows = (caller: SapoCaller, scope: string): boolean =>
    scope === "" ||
    caller.scopes === "all" ||
    caller.scopes.includes(scope) ||
    caller.scopes.includes(scope.replace(/^read_/, "write_"))

/**
 * A call under `/admin`, also answered below the base address of a shop, `/<shop>/admin`: the credentials decide the
 * shop, and a shop named in the path must be that one.
 */
export const sapoRoute = (
    method: SimulationRoute<SapoStore>["method"],
    pattern: string,
    scope: string,
    work: SapoWork,
): ReadonlyArray<SimulationRoute<SapoStore>> => {
    const handle: SimulationRoute<SapoStore>["handle"] = (request, context) => {
        const named = request.params.store
        if (named !== undefined && named !== context.state.alias) return sapoNotFound()
        const caller = callerOf(request, context)
        if (!caller) return sapoUnauthorized()
        if (!allows(caller, scope)) return sapoError(403, `This token lacks the scope ${scope}`)
        return work(request, context, caller)
    }
    return [
        { method, pattern: `/admin${pattern}`, access: "token", handle },
        { method, pattern: `/:store/admin${pattern}`, access: "token", handle },
    ]
}

/** The number a `:file` part such as `123.json` holds, or NaN. */
export const idIn = (text: string | undefined): number => Number(/^(\d+)(?:\.json)?$/.exec(text ?? "")?.[1])

/** One resource a shop lists. */
export interface SapoCollection<T extends SapoRecord> {
    /** The member a list answers under, which is the path's name too. */
    readonly plural: string
    /** The member one record answers under. */
    readonly singular: string
    /** The scope that reads it. */
    readonly scope: string
    /** Every record of it. */
    readonly all: (state: SapoStore) => ReadonlyArray<T>
    /** The records a query's own filters leave. */
    readonly filtered: (records: ReadonlyArray<T>, query: URLSearchParams) => ReadonlyArray<T>
}

/** The list, the count and the one-record call of a resource; `count.json` stands before the path of one record. */
export const sapoCollection = <T extends SapoRecord>({
    plural,
    singular,
    scope,
    all,
    filtered,
}: SapoCollection<T>): ReadonlyArray<SimulationRoute<SapoStore>> => [
    ...sapoRoute("GET", `/${plural}.json`, scope, ({ query }, { state }) => ({
        status: 200,
        json: { [plural]: listed(filtered(all(state), query), query) },
    })),
    ...sapoRoute("GET", `/${plural}/count.json`, scope, ({ query }, { state }) => ({
        status: 200,
        json: { count: matching(filtered(all(state), query), query).length },
    })),
    ...sapoRoute("GET", `/${plural}/:id`, scope, ({ params, query }, { state }) => {
        const record = all(state).find((candidate) => candidate.id === idIn(params.id))
        return record ? { status: 200, json: { [singular]: picked(record, query) } } : sapoNotFound()
    }),
]
