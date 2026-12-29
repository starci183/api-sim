import { isRecord } from "@modules/platform/primitives"
import type { DynamicsReference, DynamicsState, DynamicsValue } from "./dynamics365.contracts"
import { badRequest, DYNAMICS_CODE, missing, notSimulated } from "./dynamics365-answer.policy"
import {
    DYNAMICS_TABLES,
    isColumnLeftOut,
    lookupOf,
    type DynamicsColumn,
    type DynamicsNavigation,
    type DynamicsTableInfo,
} from "./dynamics365-table.policy"
import { GUID } from "./dynamics365-value.policy"
import type { DynamicsWrite } from "./dynamics365-write.policy"

/** What a `POST` or `PATCH` body asks for. */
export interface DynamicsBody extends Required<DynamicsWrite> {
    /** The primary key, when the body names it. */
    readonly id: string | null
}

const BIND = "@odata.bind"
const DATE = /^\d{4}-\d{2}-\d{2}$/
const REFERENCE = /(?:^|\/)([a-z]+)\(([^()]*)\)$/

const wrong = (name: string, why: string) => badRequest(`The value of '${name}' ${why}.`, DYNAMICS_CODE.argument)

const textOf = (name: string, { max }: DynamicsColumn, value: unknown): DynamicsValue => {
    if (typeof value !== "string") throw wrong(name, "is not a text")
    if (max !== undefined && value.length > max)
        throw badRequest(`The length of '${name}' exceeds the maximum of ${max}.`, DYNAMICS_CODE.tooLong)
    return asValue(value)
}

const dayOf = (name: string, value: unknown): DynamicsValue => {
    if (typeof value !== "string" || !DATE.test(value) || Number.isNaN(Date.parse(value)))
        throw wrong(name, "is not a date as 2026-01-31")
    return asValue(value)
}

const numberOf = (name: string, { type, max, min, choices }: DynamicsColumn, value: unknown): DynamicsValue => {
    if (typeof value !== "number" || !Number.isFinite(value)) throw wrong(name, "is not a number")
    if (type !== "money" && !Number.isInteger(value)) throw wrong(name, "is not a whole number")
    if (type === "choice" && choices?.[value] === undefined) throw wrong(name, "is not one of the choices")
    if ((min !== undefined && value < min) || (max !== undefined && value > max)) throw wrong(name, "is out of range")
    return asValue(value)
}

/** The value of one column, checked against its type and its limits. */
const checked = (name: string, column: DynamicsColumn, value: unknown): DynamicsValue => {
    if (value === null) return asValue(null)
    if (column.type === "text") return textOf(name, column, value)
    return column.type === "date" ? dayOf(name, value) : numberOf(name, column, value)
}

const asValue = (value: DynamicsValue): DynamicsValue => value

/** The record an `@odata.bind` names; it has to be there. */
const bound = (
    state: DynamicsState,
    name: string,
    { target }: DynamicsNavigation,
    value: unknown,
): DynamicsReference => {
    const found = typeof value === "string" ? REFERENCE.exec(value) : null
    const [, set = "", id = ""] = found ?? []
    if (set === "teams") throw notSimulated("teams as owners")
    const wanted = target === "systemuser" ? "systemusers" : DYNAMICS_TABLES[target].set
    if (set !== wanted || !GUID.test(id)) throw wrong(`${name}${BIND}`, `is not a reference as ${wanted}(<guid>)`)
    const list = target === "systemuser" ? state.users : state.tables[target]
    const guid = id.toLowerCase()
    if (!list.some((record) => record.id === guid)) throw missing(target, guid)
    return { table: target, id: guid }
}

/** What one member of a body does: a column, a lookup, the key or nothing. */
interface Body {
    readonly columns: Record<string, DynamicsValue>
    readonly lookups: Record<string, DynamicsReference | null>
    id: string | null
}

const navigationOf = (table: DynamicsTableInfo, name: string): DynamicsNavigation | undefined =>
    Object.hasOwn(table.navigations, name) ? table.navigations[name] : undefined

/** An `@odata.bind` member. */
const takeBind = (state: DynamicsState, table: DynamicsTableInfo, body: Body, name: string, value: unknown): void => {
    const navigation = navigationOf(table, name)
    if (!navigation) throw badRequest(`'${name}' is not a navigation property of ${table.name}.`)
    body.lookups[navigation.column] = value === null ? null : bound(state, name, navigation, value)
}

/** The primary key named in a body. */
const takeKey = (body: Body, name: string, value: unknown): void => {
    if (typeof value !== "string" || !GUID.test(value)) throw wrong(name, "is not a GUID")
    body.id = value.toLowerCase()
}

/** A member that writes a column. */
const takeColumn = (table: DynamicsTableInfo, body: Body, name: string, value: unknown): void => {
    if (lookupOf(table, name) !== null) throw badRequest(`Write '${name}' through its ${BIND} property.`)
    const column = Object.hasOwn(table.columns, name) ? table.columns[name] : undefined
    if (!column) {
        if (isColumnLeftOut(name)) throw notSimulated(`the column ${name}`)
        throw badRequest(`Invalid property '${name}' was found in entity '${table.name}'.`)
    }
    // Dataverse drops what only the server writes
    if (!column.readOnly) body.columns[name] = checked(name, column, value)
}

const take = (state: DynamicsState, table: DynamicsTableInfo, body: Body, name: string, value: unknown): void => {
    if (name.endsWith(BIND)) return takeBind(state, table, body, name.slice(0, -BIND.length), value)
    const navigation = navigationOf(table, name)
    if (navigation) {
        if (value !== null) throw notSimulated("creating or changing a related record inside a body")
        body.lookups[navigation.column] = null
        return
    }
    if (name === table.key) return takeKey(body, name, value)
    if (!name.startsWith("@")) takeColumn(table, body, name, value)
}

/** Reads the JSON body of a write on one table, or refuses it whole. */
export const bodyOf = async (state: DynamicsState, table: DynamicsTableInfo, raw: Buffer): Promise<DynamicsBody> => {
    const [read] = await Promise.allSettled([new Response(raw).json()])
    const value: unknown = read.status === "fulfilled" ? read.value : undefined
    if (!isRecord(value) || Array.isArray(value))
        throw badRequest("The body is not a JSON object.", DYNAMICS_CODE.argument)
    const body: Body = { columns: {}, lookups: {}, id: null }
    for (const [name, member] of Object.entries(value)) take(state, table, body, name, member)
    return body
}
