import type { SimulationContext, SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import type { DynamicsRow, DynamicsState, DynamicsValue } from "./dynamics365.contracts"
import { badRequest, DYNAMICS_CODE, ODATA_HEADERS, refusal } from "./dynamics365-answer.policy"
import { comparable, filterOf, orderOf, type DynamicsPredicate } from "./dynamics365-filter.policy"
import {
    countOf,
    expandOf,
    preferencesOf,
    queryOptionsOf,
    selectOf,
    sortOf,
    topOf,
    type DynamicsPreferences,
    type DynamicsQueryOptions,
    type DynamicsSort,
} from "./dynamics365-options.policy"
import { cursorOf, linkWith, tokenText, type DynamicsCursor } from "./dynamics365-page.policy"
import { contextOf, recordOf, referenceName, type DynamicsShape } from "./dynamics365-record.policy"
import { lookupOf, type DynamicsTableInfo } from "./dynamics365-table.policy"

/** What one read of a collection works with. */
export interface DynamicsRead {
    /** The call. */
    readonly request: SimulationRequest
    /** The connection. */
    readonly context: SimulationContext<DynamicsState>
    /** The table. */
    readonly table: DynamicsTableInfo
    /** The Web API root, ending in `/`. */
    readonly root: string
}

const DEFAULT_PAGE = 5000
const COUNT_CAP = 5000
const DELTA_DAYS_MS = 7 * 24 * 3_600_000
const NOT_WHILE_TRACKING = ["$filter", "$orderby", "$expand", "$top"]

const asValue = (value: DynamicsValue): DynamicsValue => value

/** The values a record is ordered by: each `$orderby` column, then its id, so the order never moves. */
const keyOf = (
    { context, table }: DynamicsRead,
    sorts: ReadonlyArray<DynamicsSort>,
    row: DynamicsRow,
): Array<DynamicsValue> => [
    ...sorts.map(({ name }) => {
        const lookup = lookupOf(table, name)
        const reference = lookup === null ? undefined : row.lookups[lookup]
        if (!reference) return asValue(comparable(table, row, name))
        const referred = referenceName(context.state, reference.table, reference.id)?.toLocaleLowerCase("vi")
        return asValue(referred ?? null)
    }),
    row.id,
]

const compareKeys = (
    sorts: ReadonlyArray<DynamicsSort>,
    left: ReadonlyArray<DynamicsValue>,
    right: ReadonlyArray<DynamicsValue>,
): number => {
    for (const [index, value] of left.entries()) {
        const order = orderOf(value, right[index] ?? null)
        if (order !== 0) return sorts[index]?.descending ? -order : order
    }
    return 0
}

const passesOf = (table: DynamicsTableInfo, filter: string | undefined): DynamicsPredicate =>
    filter === undefined ? () => true : filterOf(table, filter)

/** The `Preference-Applied` header of the preferences the answer honoured. */
const applied = ({ pageSize, annotations, trackChanges }: DynamicsPreferences): Record<string, string> => {
    const parts = [
        ...(pageSize === null ? [] : [`odata.maxpagesize=${pageSize}`]),
        ...(annotations === null ? [] : [`odata.include-annotations="${annotations}"`]),
        ...(trackChanges ? ["odata.track-changes"] : []),
    ]
    return { ...ODATA_HEADERS, ...(parts.length > 0 ? { "preference-applied": parts.join(",") } : {}) }
}

const refuseWhileTracking = (options: DynamicsQueryOptions): void => {
    const found = NOT_WHILE_TRACKING.find((name) => options.has(name))
    if (found)
        throw badRequest(`The "${found.slice(1)}" query parameter isn't supported when Change Tracking is enabled.`)
}

/** The last change of one record within a window. */
interface Latest {
    readonly seq: number
    readonly deleted: boolean
}

/** The records of the table that changed between the token and now, the written ones before the deleted ones. */
const changesOf = ({ context, table }: DynamicsRead, since: number, until: number) => {
    const latest = new Map<string, Latest>()
    for (const change of context.state.changes) {
        if (change.table !== table.name || change.seq <= since || change.seq > until) continue
        latest.set(change.id, { seq: change.seq, deleted: change.kind === "delete" })
    }
    return [...latest]
        .map(([id, { seq, deleted }]) => ({ id, deleted, key: [deleted ? 1 : 0, seq] }))
        .sort((left, right) => compareKeys([], left.key, right.key))
}

/** The token of a delta call, refused when the changes after it are no longer all kept. */
const sinceOf = async ({ context }: DynamicsRead, options: DynamicsQueryOptions): Promise<number> => {
    const token = await cursorOf("$deltatoken", options.get("$deltatoken"))
    const { since, at } = token ?? {}
    if (since === undefined || at === undefined) throw badRequest("The $deltatoken is not one this server issued.")
    if (context.now().getTime() - at > DELTA_DAYS_MS || since < context.state.forgotten)
        throw refusal(
            400,
            DYNAMICS_CODE.expiredStamp,
            "Version stamp associated with the delta token has expired. Please perform a full sync.",
        )
    return since
}

const deltaLink = (read: DynamicsRead, until: number): string => {
    const token = tokenText({ since: until, at: read.context.now().getTime() })
    return linkWith(`${read.root}${read.table.set}`, read.request.query, "$deltatoken", token)
}

const nextLink = (read: DynamicsRead, cursor: DynamicsCursor): string => {
    const { request, root, table } = read
    const query = new URLSearchParams(request.query)
    const token = tokenText(cursor)
    const delta = query.get("$deltatoken")
    const link = linkWith(`${root}${table.set}`, query, "$skiptoken", token)
    return delta === null ? link : `${link}&$deltatoken=${encodeURIComponent(delta)}`
}

const shapeOf = (read: DynamicsRead, options: DynamicsQueryOptions): DynamicsShape => ({
    table: read.table,
    select: selectOf(read.table, options.get("$select")),
    expand: expandOf(read.table, options.get("$expand")),
    preferences: preferencesOf(read.request.headers.prefer),
})

/** One page of the changes since a delta token. */
const delta = async (
    read: DynamicsRead,
    options: DynamicsQueryOptions,
    shape: DynamicsShape,
): Promise<SimulationResponse> => {
    const since = await sinceOf(read, options)
    const page = await cursorOf("$skiptoken", options.get("$skiptoken"))
    const until = page?.until ?? read.context.state.sequence
    const { after } = page ?? {}
    read.context.state.deltaRead = until
    const entries = changesOf(read, since, until).filter(
        ({ key }) => after === undefined || compareKeys([], key, after) > 0,
    )
    const size = shape.preferences.pageSize ?? DEFAULT_PAGE
    const shown = entries.slice(0, size)
    const last = shown.at(-1)
    const rows = read.context.state.tables[read.table.name]
    const value = shown.flatMap(({ id, deleted }) => {
        if (deleted)
            return [
                { "@odata.context": `${read.root}$metadata#${read.table.set}/$deletedEntity`, id, reason: "deleted" },
            ]
        const row = rows.find((candidate) => candidate.id === id)
        return row ? [recordOf(read.context.state, shape, row)] : []
    })
    const link =
        entries.length > shown.length && last
            ? { "@odata.nextLink": nextLink(read, { after: last.key, until }) }
            : { "@odata.deltaLink": deltaLink(read, until) }
    return {
        status: 200,
        headers: applied(shape.preferences),
        json: { "@odata.context": `${read.root}$metadata#${contextOf(shape)}/$delta`, ...link, value },
    }
}

/** The records the query keeps, in the order it asks for. */
const sortedRows = (read: DynamicsRead, options: DynamicsQueryOptions, sorts: ReadonlyArray<DynamicsSort>) => {
    const passes = passesOf(read.table, options.get("$filter"))
    return read.context.state.tables[read.table.name]
        .filter((row) => passes(row))
        .map((row) => ({ row, key: keyOf(read, sorts, row) }))
        .sort((left, right) => compareKeys(sorts, left.key, right.key))
}

/** `GET <set>`: the records the query keeps, in its order, one page of them. */
export const listRecords = async (read: DynamicsRead): Promise<SimulationResponse> => {
    const options = queryOptionsOf(read.request.query)
    const shape = shapeOf(read, options)
    if (shape.preferences.trackChanges || options.has("$deltatoken")) refuseWhileTracking(options)
    if (options.has("$deltatoken")) return delta(read, options, shape)
    const sorts = sortOf(read.table, options.get("$orderby"))
    const top = topOf(options.get("$top"))
    const counted = countOf(options.get("$count"))
    const found = sortedRows(read, options, sorts)
    const { pageSize } = shape.preferences
    const page = await cursorOf("$skiptoken", options.get("$skiptoken"))
    const { after } = page ?? {}
    const limited = pageSize === null && top !== null ? found.slice(0, top) : found
    const rest = limited.filter(({ key }) => after === undefined || compareKeys(sorts, key, after) > 0)
    const shown = rest.slice(0, pageSize ?? DEFAULT_PAGE)
    const last = shown.at(-1)
    // a token of a tracked list carries `since`, so its later pages end in a delta link even without the header
    const follows = shape.preferences.trackChanges || page?.since !== undefined
    const until = page?.until ?? read.context.state.sequence
    const cursor = { after: last?.key, until, ...(follows ? { since: 0 } : {}) }
    const more = rest.length > shown.length
    const tracked = follows && !more ? { "@odata.deltaLink": deltaLink(read, until) } : {}
    return {
        status: 200,
        headers: applied(shape.preferences),
        json: {
            "@odata.context": `${read.root}$metadata#${contextOf(shape)}`,
            ...(counted ? { "@odata.count": Math.min(found.length, COUNT_CAP) } : {}),
            ...tracked,
            value: shown.map(({ row }) => recordOf(read.context.state, shape, row)),
            ...(more ? { "@odata.nextLink": nextLink(read, cursor) } : {}),
        },
    }
}

/** `GET <set>/$count`: the number of records, or of changes since a delta token, as plain text. */
export const countRecords = async (read: DynamicsRead): Promise<SimulationResponse> => {
    const options = queryOptionsOf(read.request.query)
    const other = [...options.keys()].find((name) => name !== "$filter" && name !== "$deltatoken")
    if (other) throw badRequest(`The query parameter ${other} is not supported with $count.`)
    const filter = options.get("$filter")
    const passes = passesOf(read.table, filter)
    const number = options.has("$deltatoken")
        ? changesOf(read, await sinceOf(read, options), read.context.state.sequence).length
        : read.context.state.tables[read.table.name].filter((row) => passes(row)).length
    return {
        status: 200,
        headers: { ...ODATA_HEADERS, "content-type": "text/plain; charset=utf-8" },
        body: String(Math.min(number, COUNT_CAP)),
    }
}
