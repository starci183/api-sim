import type { DynamicsRow, DynamicsState, DynamicsValue } from "./dynamics365.contracts"
import { DYNAMICS_TABLES, lookupOf, type DynamicsTableInfo } from "./dynamics365-table.policy"
import { wantsAnnotation, type DynamicsExpand, type DynamicsPreferences } from "./dynamics365-options.policy"
import { namesOf, typeOf, valueOf } from "./dynamics365-value.policy"

/** How the records of one call are written. */
export interface DynamicsShape {
    /** The table. */
    readonly table: DynamicsTableInfo
    /** The names asked for, or null. */
    readonly select: ReadonlyArray<string> | null
    /** The expanded records. */
    readonly expand: ReadonlyArray<DynamicsExpand>
    /** What the caller prefers. */
    readonly preferences: DynamicsPreferences
}

const FORMATTED = "OData.Community.Display.V1.FormattedValue"
const LOGICAL_NAME = "Microsoft.Dynamics.CRM.lookuplogicalname"
const NAVIGATION = "Microsoft.Dynamics.CRM.associatednavigationproperty"
// the display zone of the made-up environment
const ZONE_MS = 7 * 3_600_000

/** The calendar day where the simulated shop is: what a date column holds for a thing done at that moment. */
export const shopDayOf = (at: Date): string => new Date(at.getTime() + ZONE_MS).toISOString().slice(0, 10)

/** The name a lookup shows: the primary name of the record it points at. */
export const referenceName = (state: DynamicsState, table: string, id: string): string | null => {
    if (table === "systemuser") return state.users.find((user) => user.id === id)?.fullname ?? null
    const info = Object.values(DYNAMICS_TABLES).find((candidate) => candidate.name === table)
    if (!info) return null
    const row = state.tables[info.name].find((candidate) => candidate.id === id)
    if (!row) return null
    const name = valueOf(info, row, info.primaryName)
    return name === null ? null : String(name)
}

const dayText = (date: Date): string => `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`

const momentText = (iso: string): string => {
    const local = new Date(Date.parse(iso) + ZONE_MS)
    const hours = local.getUTCHours()
    const minutes = String(local.getUTCMinutes()).padStart(2, "0")
    return `${dayText(local)} ${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`
}

/** The formatted value of a column that is not a lookup; null when Dataverse sends none. */
const formatted = (table: DynamicsTableInfo, name: string, value: DynamicsValue): string | null => {
    const type = typeOf(table, name)
    if (value === null) return null
    if (type === "choice") return table.columns[name]?.choices?.[Number(value)] ?? null
    if (type === "money") return `\u20ab${Number(value).toLocaleString("en-US")}`
    if (type === "int") return Number(value).toLocaleString("en-US")
    if (type === "datetime") return momentText(String(value))
    return type === "date" ? dayText(new Date(String(value))) : null
}

/** One column of a record with the annotations the call asked for. */
const member = (
    state: DynamicsState,
    shape: DynamicsShape,
    row: DynamicsRow,
    name: string,
): Array<[string, unknown]> => {
    const { table, preferences } = shape
    const value = valueOf(table, row, name)
    const lookup = lookupOf(table, name)
    const reference = lookup === "ownerid" ? { table: "systemuser", id: row.ownerid } : row.lookups[lookup ?? ""]
    const annotate = (annotation: string, text: string | null): Array<[string, unknown]> =>
        text !== null && wantsAnnotation(preferences, annotation) ? [[`${name}@${annotation}`, text]] : []
    if (lookup === null) return [[name, value], ...annotate(FORMATTED, formatted(table, name, value))]
    if (!reference) return [[name, value]]
    const navigation = Object.entries(table.navigations).find(
        ([, { column, target }]) => column === lookup && target === reference.table,
    )
    return [
        [name, value],
        ...annotate(FORMATTED, referenceName(state, reference.table, reference.id)),
        ...annotate(NAVIGATION, navigation?.[0] ?? null),
        ...annotate(LOGICAL_NAME, reference.table),
    ]
}

/** The `@odata.etag` of a version. */
export const etagOf = (version: number): string => `W/"${version}"`

const expanded = (
    state: DynamicsState,
    shape: DynamicsShape,
    row: DynamicsRow,
    { navigation, select }: DynamicsExpand,
): Record<string, unknown> | null => {
    const id = navigation.column === "ownerid" ? row.ownerid : row.lookups[navigation.column]?.id
    if (navigation.target === "systemuser") {
        const user = state.users.find((candidate) => candidate.id === id)
        if (!user) return null
        const all = select === null || select.includes("fullname")
        return {
            "@odata.type": "#Microsoft.Dynamics.CRM.systemuser",
            ...(all ? { fullname: user.fullname } : {}),
            ownerid: user.id,
        }
    }
    const reference = row.lookups[navigation.column]
    if (reference?.table !== navigation.target) return null
    const table = DYNAMICS_TABLES[navigation.target]
    const found = state.tables[table.name].find((candidate) => candidate.id === id)
    return found ? recordOf(state, { ...shape, table, select, expand: [] }, found) : null
}

/** A record as the Web API writes it: the etag, the columns asked for, the key and the expanded records. */
export const recordOf = (state: DynamicsState, shape: DynamicsShape, row: DynamicsRow): Record<string, unknown> => {
    const { table, select, expand } = shape
    const names = select === null ? namesOf(table) : [...new Set([...select, table.key])]
    return Object.fromEntries([
        ["@odata.etag", etagOf(row.version)],
        ...names.flatMap((name) => member(state, shape, row, name)),
        ...expand.map((one): [string, unknown] => [one.name, expanded(state, shape, row, one)]),
    ])
}

/** The part of `@odata.context` after `$metadata#`. */
export const contextOf = ({ table, select, expand }: DynamicsShape): string => {
    const parts = [...(select ?? []), ...expand.map(({ name, select: inner }) => `${name}(${(inner ?? []).join(",")})`)]
    return parts.length === 0 ? table.set : `${table.set}(${parts.join(",")})`
}
