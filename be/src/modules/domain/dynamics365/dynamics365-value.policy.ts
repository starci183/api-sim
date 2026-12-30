import type { DynamicsRow, DynamicsValue } from "./dynamics365.contracts"
import { lookupOf, type DynamicsColumnType, type DynamicsTableInfo } from "./dynamics365-table.policy"

/** A GUID as the Web API writes it. */
export const GUID: RegExp = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A GUID made of 32 hex characters. */
export const guidOf = (hex: string): string =>
    `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`

/** The first and last name as Dataverse joins them; null when both are empty. */
const fullName = (columns: DynamicsRow["columns"]): string | null =>
    [columns.firstname, columns.lastname].filter(Boolean).join(" ") || null

/** The type of a name a query or a body may use on a table; null when the table has none. */
export const typeOf = (table: DynamicsTableInfo, name: string): DynamicsColumnType | null => {
    if (name === table.key || lookupOf(table, name) !== null) return "guid"
    return Object.hasOwn(table.columns, name) ? (table.columns[name]?.type ?? null) : null
}

/** Every name a record of a table answers to, the key first and the lookups last. */
export const namesOf = (table: DynamicsTableInfo): Array<string> => [
    table.key,
    ...Object.keys(table.columns),
    ...new Set(Object.values(table.navigations).map(({ column }) => `_${column}_value`)),
]

/** What the screens call a record: its name, or the subject and the person of a lead. */
export const titleOf = ({ columns }: DynamicsRow): string =>
    [columns.subject ?? columns.name, fullName(columns)].filter(Boolean).join(", ")

const asValue = (value: DynamicsValue): DynamicsValue => value

/** The value a record has under a name. */
export const valueOf = (table: DynamicsTableInfo, row: DynamicsRow, name: string): DynamicsValue => {
    if (name === table.key) return asValue(row.id)
    const lookup = lookupOf(table, name)
    if (lookup === "ownerid") return asValue(row.ownerid)
    if (lookup !== null) return asValue(row.lookups[lookup]?.id ?? null)
    if (name === "fullname") return asValue(fullName(row.columns))
    if (name === "statecode" || name === "statuscode" || name === "createdon" || name === "modifiedon")
        return asValue(row[name])
    return asValue(row.columns[name] ?? null)
}
