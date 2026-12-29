import type { SimulationContext, SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import type { DynamicsRow, DynamicsState } from "./dynamics365.contracts"
import { badRequest, DYNAMICS_CODE, missing, ODATA_HEADERS, refusal } from "./dynamics365-answer.policy"
import { bodyOf } from "./dynamics365-body.policy"
import { expandOf, preferencesOf, queryOptionsOf, selectOf } from "./dynamics365-options.policy"
import type { DynamicsRead } from "./dynamics365-list.policy"
import { contextOf, etagOf, recordOf, type DynamicsShape } from "./dynamics365-record.policy"
import { guidOf } from "./dynamics365-value.policy"
import { createRow, deleteRow, updateRow } from "./dynamics365-write.policy"

const NO_CONTENT = 204

/** The shape a call on one record asks for: only `$select` and `$expand` go with one. */
const shapeOf = ({ request, table }: DynamicsRead): DynamicsShape => {
    const options = queryOptionsOf(request.query)
    const other = [...options.keys()].find((name) => name !== "$select" && name !== "$expand")
    if (other) throw badRequest(`The query parameter ${other} is not supported on a single record.`)
    return {
        table,
        select: selectOf(table, options.get("$select")),
        expand: expandOf(table, options.get("$expand")),
        preferences: preferencesOf(request.headers.prefer),
    }
}

const rowOf = ({ context, table }: DynamicsRead, id: string): DynamicsRow => {
    const found = context.state.tables[table.name].find((row) => row.id === id)
    if (!found) throw missing(table.name, id)
    return found
}

/** One record as an answer of its own. */
const answered = (read: DynamicsRead, shape: DynamicsShape, row: DynamicsRow, status: number): SimulationResponse => {
    const { "@odata.etag": etag, ...rest } = recordOf(read.context.state, shape, row)
    const address = `${read.root}$metadata#${contextOf(shape)}/$entity`
    const annotations = shape.preferences.annotations
    return {
        status,
        headers: {
            ...ODATA_HEADERS,
            etag: String(etag),
            ...(annotations === null ? {} : { "preference-applied": `odata.include-annotations="${annotations}"` }),
        },
        json: { "@odata.context": address, "@odata.etag": etag, ...rest },
    }
}

/** `GET <set>(<id>)`: the record, or 304 when the caller's etag is still the one it has. */
export const getRecord = (read: DynamicsRead, id: string): SimulationResponse => {
    const shape = shapeOf(read)
    const row = rowOf(read, id)
    const plain = shape.expand.length === 0 && shape.preferences.annotations === null
    if (plain && read.request.headers["if-none-match"] === etagOf(row.version))
        return { status: 304, headers: ODATA_HEADERS }
    return answered(read, shape, row, 200)
}

/** What a write answers: the record when the caller asked for it, else its address. */
const written = (read: DynamicsRead, shape: DynamicsShape, row: DynamicsRow, created: boolean): SimulationResponse => {
    if (shape.preferences.representation) {
        const answer = answered(read, shape, row, created ? 201 : 200)
        return { ...answer, headers: { ...answer.headers, "preference-applied": "return=representation" } }
    }
    const address = `${read.root}${read.table.set}(${row.id})`
    return { status: NO_CONTENT, headers: { ...ODATA_HEADERS, "odata-entityid": address } }
}

const actor = ({ state }: SimulationContext<DynamicsState>): string => state.appUserId

/** `POST <set>`. */
export const postRecord = async (read: DynamicsRead): Promise<SimulationResponse> => {
    const shape = shapeOf(read)
    const { context, table, request } = read
    const { id, ...write } = await bodyOf(context.state, table, request.rawBody)
    const made = id ?? guidOf(context.randomHex(32))
    const { row } = createRow(context, table.name, write, { userId: actor(context), id: made })
    return written(read, shape, row, true)
}

/** Whether `If-Match` names a version the record no longer has. */
const stale = (request: SimulationRequest, row: DynamicsRow): boolean => {
    const wanted = request.headers["if-match"]
    return wanted !== undefined && wanted !== "*" && wanted !== etagOf(row.version)
}

const mismatch = () =>
    refusal(
        412,
        DYNAMICS_CODE.mismatch,
        "The version of the existing record doesn't match the RowVersion property provided.",
    )

/** `PATCH <set>(<id>)`: changes the record, and without `If-Match` makes it when it is not there. */
export const patchRecord = async (read: DynamicsRead, id: string): Promise<SimulationResponse> => {
    const shape = shapeOf(read)
    const { context, table, request } = read
    const { id: named, ...write } = await bodyOf(context.state, table, request.rawBody)
    if (named !== null && named !== id) throw badRequest("The primary key of a record cannot be changed.")
    const found = context.state.tables[table.name].find((row) => row.id === id)
    if (!found) {
        if (request.headers["if-match"] !== undefined) throw missing(table.name, id)
        const { row } = createRow(context, table.name, write, { userId: actor(context), id })
        return written(read, shape, row, true)
    }
    if (request.headers["if-none-match"] === "*")
        throw refusal(412, DYNAMICS_CODE.duplicate, "A record with matching key values already exists.")
    if (stale(request, found)) throw mismatch()
    updateRow(context, table.name, found, write, actor(context))
    return written(read, shape, found, false)
}

/** `DELETE <set>(<id>)`. */
export const removeRecord = (read: DynamicsRead, id: string): SimulationResponse => {
    const row = rowOf(read, id)
    if (stale(read.request, row)) throw mismatch()
    deleteRow(read.context, read.table.name, row, actor(read.context))
    return { status: NO_CONTENT, headers: ODATA_HEADERS }
}
