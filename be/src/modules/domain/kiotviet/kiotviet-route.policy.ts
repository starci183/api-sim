import { bearerToken, matchesSecret } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { KiotVietStore } from "./kiotviet.contracts"
import { kiotvietError, kiotvietLimited, kiotvietUnauthorized } from "./kiotviet-answer.policy"
import { kiotvietWords } from "./kiotviet-words.policy"

/** The GET calls one store takes in an hour, as documented; assumed to be counted per store. */
export const READS_AN_HOUR = 5000
const HOUR_MS = 3_600_000

/** What an app finds by its id or by its code. */
export interface KiotVietNamed {
    /** Its id. */
    readonly id: string
    /** The code the store shows. */
    readonly code: string
}

/** The work of one call that carries a living token. */
export type KiotVietWork = (
    request: SimulationRequest,
    context: SimulationContext<KiotVietStore>,
) => SimulationResponse | Promise<SimulationResponse>

const isLiving = (request: SimulationRequest, context: SimulationContext<KiotVietStore>): boolean => {
    const given = bearerToken(request.headers.authorization)
    const now = context.now().getTime()
    return context.state.tokens.some((token) => matchesSecret(given, token.value) && Date.parse(token.expiresAt) > now)
}

/** Counts one GET and says whether the hour is full. */
const isOverLimit = (context: SimulationContext<KiotVietStore>): boolean => {
    const { state } = context
    const now = context.now()
    if (now.getTime() - Date.parse(state.reads.since) >= HOUR_MS) state.reads = { since: now.toISOString(), count: 0 }
    state.reads.count += 1
    return state.reads.count > READS_AN_HOUR
}

/** A call of the public API: the store is on, the token lives, `Retailer` names this store and the hour is not full. */
export const kiotvietRoute = (
    method: SimulationRoute<KiotVietStore>["method"],
    pattern: string,
    work: KiotVietWork,
): SimulationRoute<KiotVietStore> => ({
    method,
    pattern,
    access: "token",
    handle: (request, context) => {
        const { values } = context.settings
        const isStore = request.headers.retailer === context.place?.fields.retailer
        if (values.apiOn !== "true" || !isStore || !isLiving(request, context)) return kiotvietUnauthorized()
        if (method === "GET" && isOverLimit(context)) return kiotvietLimited()
        return work(request, context)
    },
})

/** An order call, which the setting of the store that allows ordering can switch off. */
export const kiotvietOrderRoute = (
    method: SimulationRoute<KiotVietStore>["method"],
    pattern: string,
    work: KiotVietWork,
): SimulationRoute<KiotVietStore> =>
    kiotvietRoute(method, pattern, (request, context) =>
        context.settings.values.allowOrders === "true"
            ? work(request, context)
            : kiotvietError(400, kiotvietWords("message.ordersOff")),
    )

/** One kind of record an app reads by its id or by its code. */
export interface KiotVietRecords<Record> {
    /** The list path, such as `/orders`. */
    readonly path: string
    /** The records of a store. */
    readonly records: (context: SimulationContext<KiotVietStore>) => ReadonlyArray<Record>
    /** What answers one record, or its absence. */
    readonly one: (context: SimulationContext<KiotVietStore>, record: Record | undefined) => SimulationResponse
    /** The route maker, when these calls have a gate of their own. */
    readonly route?: typeof kiotvietRoute
}

/** `GET <path>/code/:code` and `GET <path>/:id`; the fixed path stands before `:id`. */
export const kiotvietLookups = <Record extends KiotVietNamed>({
    path,
    records,
    one,
    route = kiotvietRoute,
}: KiotVietRecords<Record>): Array<SimulationRoute<KiotVietStore>> => [
    route("GET", `${path}/code/:code`, (request, context) =>
        one(
            context,
            records(context).find((each) => each.code === request.params.code),
        ),
    ),
    route("GET", `${path}/:id`, (request, context) =>
        one(
            context,
            records(context).find((each) => each.id === request.params.id),
        ),
    ),
]
