import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { DynamicsState } from "./dynamics365.contracts"
import {
    answerOfRefusal,
    badRequest,
    dynamicsNotFound,
    dynamicsUnauthorized,
    isRefusal,
    notSimulated,
    ODATA_HEADERS,
    refusal,
} from "./dynamics365-answer.policy"
import { countRecords, listRecords, type DynamicsRead } from "./dynamics365-list.policy"
import { getRecord, patchRecord, postRecord, removeRecord } from "./dynamics365-row.policy"
import { tableOfSet, type DynamicsTableInfo } from "./dynamics365-table.policy"
import { bearerOf } from "./dynamics365-token.policy"
import { GUID } from "./dynamics365-value.policy"

type Method = SimulationRoute<DynamicsState>["method"]

const VERSIONS: ReadonlySet<string> = new Set(["v9.0", "v9.1", "v9.2"])
const PATH = /^([$\w.]+)(?:\(([^()]*)\))?(?:\/(.*))?$/s

const whoAmI = (context: SimulationContext<DynamicsState>, root: string): SimulationResponse => {
    const { businessUnitId, appUserId, organizationId } = context.state
    return {
        status: 200,
        headers: ODATA_HEADERS,
        json: {
            "@odata.context": `${root}$metadata#Microsoft.Dynamics.CRM.WhoAmIResponse`,
            BusinessUnitId: businessUnitId,
            UserId: appUserId,
            OrganizationId: organizationId,
        },
    }
}

const onCollection = (read: DynamicsRead, method: Method): Promise<SimulationResponse> => {
    if (method === "GET") return listRecords(read)
    if (method === "POST") return postRecord(read)
    throw refusal(405, "", `${method} is not allowed on a collection.`)
}

const onRecord = (read: DynamicsRead, method: Method, id: string): SimulationResponse | Promise<SimulationResponse> => {
    if (method === "GET") return getRecord(read, id)
    if (method === "PATCH") return patchRecord(read, id)
    if (method === "DELETE") return removeRecord(read, id)
    if (method === "PUT") throw notSimulated("PUT on a record")
    throw notSimulated("actions bound to a record")
}

const heldTable = (name: string): DynamicsTableInfo => {
    if (name.startsWith("$")) throw notSimulated(name)
    const table = tableOfSet(name)
    if (!table) throw notSimulated(`the entity set or action "${name}"`)
    return table
}

/** A path that ends at the entity set, or in its count. */
const onSet = (read: DynamicsRead, method: Method, rest: string | undefined): Promise<SimulationResponse> => {
    if (rest === undefined) return onCollection(read, method)
    if (rest === "$count" && method === "GET") return countRecords(read)
    throw notSimulated(`"${rest}" after an entity set`)
}

/** Sends a call of the Web API to what its path names, refusing what the simulator does not hold. */
const dispatch = (
    method: Method,
    request: SimulationRequest,
    context: SimulationContext<DynamicsState>,
): SimulationResponse | Promise<SimulationResponse> => {
    const { version = "", path = "" } = request.params
    if (!VERSIONS.has(version)) return dynamicsNotFound()
    const root = `${context.origin}/api/data/${version}/`
    if (path === "") throw notSimulated("the service document")
    const found = PATH.exec(path)
    const [, name = "", key, rest] = found ?? []
    if (!found) throw notSimulated(`the address "${path}"`)
    if ((name === "WhoAmI" || name === "WhoAmI()") && method === "GET") return whoAmI(context, root)
    const read: DynamicsRead = { request, context, table: heldTable(name), root }
    if (key === undefined) return onSet(read, method, rest)
    if (key.includes("=")) throw notSimulated("alternate keys")
    if (!GUID.test(key)) throw badRequest("The key of a record is a GUID.")
    if (rest !== undefined) throw notSimulated("columns, navigation properties and actions of one record")
    return onRecord(read, method, key.toLowerCase())
}

/** The route of one method over the whole Web API: the token first, then the path. */
const route = (method: Method): SimulationRoute<DynamicsState> => ({
    method,
    pattern: "/api/data/:version/*path",
    access: "token",
    handle: async (request, context) => {
        const value = bearerOf(request)
        const now = context.now().getTime()
        const living = context.state.tokens.some((held) => held.value === value && Date.parse(held.expiresAt) > now)
        if (!living) return dynamicsUnauthorized()
        try {
            return await dispatch(method, request, context)
        } catch (error) {
            if (!isRefusal(error)) throw error
            return answerOfRefusal(error)
        }
    },
})

/** The Web API routes. */
export const DYNAMICS_DATA_ROUTES: ReadonlyArray<SimulationRoute<DynamicsState>> = (
    ["GET", "POST", "PATCH", "PUT", "DELETE"] as const
).map((method) => route(method))
