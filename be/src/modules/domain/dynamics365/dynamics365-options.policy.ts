import { badRequest, notSimulated } from "./dynamics365-answer.policy"
import {
    DYNAMICS_TABLES,
    isColumnLeftOut,
    type DynamicsNavigation,
    type DynamicsTableInfo,
} from "./dynamics365-table.policy"
import { typeOf } from "./dynamics365-value.policy"

/** One expanded navigation property with the columns it was asked for, or null for all. */
export interface DynamicsExpand {
    /** The navigation property. */
    readonly name: string
    /** The lookup column and the table it points at. */
    readonly navigation: DynamicsNavigation
    /** The names in its `$select`. */
    readonly select: ReadonlyArray<string> | null
}

/** One key of `$orderby`. */
export interface DynamicsSort {
    /** The column. */
    readonly name: string
    /** True for `desc`. */
    readonly descending: boolean
}

/** What the `Prefer` header asks for. */
export interface DynamicsPreferences {
    /** `odata.maxpagesize`, when it is one Dataverse honours. */
    readonly pageSize: number | null
    /** `odata.include-annotations` as sent, without quotes; null when not asked. */
    readonly annotations: string | null
    /** `odata.track-changes`. */
    readonly trackChanges: boolean
    /** `return=representation`. */
    readonly representation: boolean
}

/** The query options of one call, each checked. */
export type DynamicsQueryOptions = ReadonlyMap<string, string>

const KNOWN: ReadonlySet<string> = new Set([
    "$select",
    "$filter",
    "$orderby",
    "$top",
    "$count",
    "$expand",
    "$skiptoken",
    "$deltatoken",
])
const MAX_PAGE = 5000
const PREFERENCE = /([\w.-]+)(?:\s*=\s*("[^"]*"|[^,]*))?/g

/** The options of a query, refusing one that is doubled, refused by Dataverse or not simulated. */
export const queryOptionsOf = (query: URLSearchParams): DynamicsQueryOptions => {
    const options = new Map<string, string>()
    for (const [name, value] of query) {
        if (name === "$apply") throw notSimulated("$apply")
        if (!name.startsWith("$")) throw notSimulated(`the query option "${name}"`)
        if (!KNOWN.has(name)) throw badRequest(`The query parameter ${name} is not supported.`)
        if (options.has(name)) throw badRequest(`The query parameter ${name} is given twice.`)
        options.set(name, value)
    }
    return options
}

/** The `Prefer` header read into its preferences. */
export const preferencesOf = (header: string | undefined): DynamicsPreferences => {
    const given = new Map(
        [...(header ?? "").matchAll(PREFERENCE)].map(([, name = "", value = ""]) => [
            name.toLowerCase(),
            value.trim().replaceAll(/^"|"$/g, ""),
        ]),
    )
    const size = Number(given.get("odata.maxpagesize"))
    return {
        pageSize: Number.isInteger(size) && size >= 1 && size <= MAX_PAGE ? size : null,
        annotations: given.get("odata.include-annotations") ?? null,
        trackChanges: given.has("odata.track-changes"),
        representation: given.get("return") === "representation",
    }
}

/** Whether the header asked for this annotation, by name, by `*` or by a namespace and `.*`. */
export const wantsAnnotation = ({ annotations }: DynamicsPreferences, name: string): boolean =>
    (annotations ?? "")
        .split(",")
        .map((part) => part.trim())
        .some((part) => part === "*" || part === name || (part.endsWith(".*") && name.startsWith(part.slice(0, -1))))

const checkedColumn = (table: DynamicsTableInfo, name: string): string => {
    if (typeOf(table, name) !== null) return name
    if (isColumnLeftOut(name)) throw notSimulated(`the column ${name}`)
    if (name === "*") throw notSimulated("$select=*")
    throw badRequest(`Could not find a property named '${name}' on type '${table.name}'.`)
}

const listOf = (value: string): Array<string> => value.split(",").map((part) => part.trim())

/** The names of a `$select`, or null when there is none. */
export const selectOf = (table: DynamicsTableInfo, value: string | undefined): ReadonlyArray<string> | null =>
    value === undefined ? null : [...new Set(listOf(value).map((name) => checkedColumn(table, name)))]

/** The keys of an `$orderby`. */
export const sortOf = (table: DynamicsTableInfo, value: string | undefined): Array<DynamicsSort> =>
    value === undefined
        ? []
        : listOf(value).map((part) => {
              const [name = "", direction = "asc", ...rest] = part.split(/\s+/)
              if (name.includes("/")) throw notSimulated("ordering by a column of a related record")
              if (rest.length > 0 || (direction !== "asc" && direction !== "desc"))
                  throw badRequest(`Syntax error in the $orderby at "${part}".`)
              return { name: checkedColumn(table, name), descending: direction === "desc" }
          })

/** `$top`, or null. */
export const topOf = (value: string | undefined): number | null => {
    if (value === undefined) return null
    const top = Number(value)
    if (!/^\d+$/.test(value) || top < 1) throw badRequest("$top takes a positive integer.")
    return top
}

/** Whether `$count=true` was asked. */
export const countOf = (value: string | undefined): boolean => {
    if (value === undefined || value === "false") return false
    if (value === "true") return true
    throw badRequest("$count takes true or false.")
}

/** The parts of a list whose commas do not stand inside parentheses. */
const topLevel = (value: string): Array<string> => {
    const parts = [""]
    let depth = 0
    for (const character of value) {
        if (character === "(") depth += 1
        if (character === ")") depth -= 1
        if (character === "," && depth === 0) parts.push("")
        else parts[parts.length - 1] += character
    }
    if (depth !== 0) throw badRequest("The parentheses of the $expand do not match.")
    return parts.map((part) => part.trim())
}

const innerSelect = (target: DynamicsNavigation["target"], options: string): ReadonlyArray<string> => {
    if (/\$(?:count|skip|search|levels)\b/.test(options))
        throw badRequest("$count, $skip, $search and $levels are not supported inside $expand.")
    if (/\$(?:filter|orderby|top)\b/.test(options)) throw notSimulated("$filter, $orderby and $top inside $expand")
    if (options.includes("$expand")) throw notSimulated("a nested $expand")
    const found = /^\$select=([^;()]+)$/.exec(options.trim())
    if (!found?.[1]) throw badRequest(`Syntax error inside the $expand at "${options}".`)
    const names = listOf(found[1])
    if (target !== "systemuser") return names.map((name) => checkedColumn(DYNAMICS_TABLES[target], name))
    if (names.every((name) => name === "fullname" || name === "ownerid")) return names
    throw notSimulated("columns of a user other than fullname")
}

/** The navigation properties of an `$expand`: single-valued ones, one level deep. */
export const expandOf = (table: DynamicsTableInfo, value: string | undefined): Array<DynamicsExpand> =>
    value === undefined
        ? []
        : topLevel(value).map((part) => {
              const found = /^([\w.]+)(\/\$ref)?(?:\((.*)\))?$/s.exec(part)
              const name = found?.[1] ?? ""
              const navigation = Object.hasOwn(table.navigations, name) ? table.navigations[name] : undefined
              if (found?.[2]) {
                  if (navigation) throw notSimulated("$ref in $expand")
                  throw badRequest("$ref is not supported in the $expand of a collection.")
              }
              if (!found) throw badRequest(`Syntax error in the $expand at "${part}".`)
              if (!navigation) throw notSimulated(`the $expand of "${name}" (only single-valued lookups are held)`)
              const inner = found[3]
              return { name, navigation, select: inner === undefined ? null : innerSelect(navigation.target, inner) }
          })
