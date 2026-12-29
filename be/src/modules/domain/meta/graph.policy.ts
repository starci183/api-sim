import { isRecord } from "@modules/platform/primitives"
import { badParameter } from "./errors.policy"
import { parseFields } from "./fields.policy"
import type { FieldSelection, GraphCall, GraphEdge, GraphNode, LinkBase, Selection } from "./graph.contracts"
import { textOf } from "./request.policy"

const DEFAULT_LIMIT = 25
const MAX_LIMIT = 100

/** The time as Graph writes it: `2026-01-15T03:00:00+0000`. */
export const graphTime = (iso: string): string => `${iso.slice(0, 19)}+0000`

const cursorOf = (id: string): string => Buffer.from(id).toString("base64url")

/** The paging choices of one connection. */
export interface PageChoice {
    /** Page size as the caller wrote it; 25 when absent. */
    readonly limit?: string
    /** Cursor of the item the page starts after. */
    readonly after?: string
    /** Cursor of the item the page ends before. */
    readonly before?: string
    /** `reverse_chronological` or `chronological` as the caller wrote it. */
    readonly order?: string
    /** `true` asks for the `summary` object of the edge. */
    readonly summary?: string
}

/** One page of a connection with the path its links point at. */
export interface PageInput {
    /** The whole connection to cut a page from. */
    readonly edge: GraphEdge
    /** Paging parameters of this connection. */
    readonly choice: PageChoice
    /** Fields to answer for each node; null answers the defaults. */
    readonly selection: Selection | null
    /** Path after the version that `next` and `previous` point at. */
    readonly path: string
    /** Host and parameters the links are built from. */
    readonly links: LinkBase
}

const limitOf = (value: string | undefined): number => {
    if (value === undefined || value === "") return DEFAULT_LIMIT
    const limit = Number(value)
    if (!Number.isInteger(limit) || limit < 0) throw badParameter("limit must be a whole number.")
    return Math.min(limit, MAX_LIMIT)
}

const linkOf = (input: PageInput, key: "after" | "before", cursor: string): string => {
    const url = new URL(input.path, input.links.origin)
    for (const [name, value] of Object.entries(input.links.params))
        if (typeof value === "string" && name !== "after" && name !== "before") url.searchParams.set(name, value)
    url.searchParams.set(key, cursor)
    return url.toString()
}

interface Window {
    readonly start: number
    readonly end: number
}

/** The slice the cursors name; an unknown cursor gives an empty page. */
const windowOf = (ids: ReadonlyArray<string>, choice: PageChoice): Window => {
    const limit = limitOf(choice.limit)
    const cursors = ids.map((id) => cursorOf(id))
    if (choice.before) {
        const end = Math.max(cursors.indexOf(choice.before), 0)
        return { start: Math.max(end - limit, 0), end }
    }
    const start = choice.after ? cursors.indexOf(choice.after) + 1 || ids.length : 0
    return { start, end: Math.min(start + limit, ids.length) }
}

/** `{data, paging, summary}` of a connection, projected with the selection. */
export const pageOf = (input: PageInput): Record<string, unknown> => {
    const { edge, choice, selection } = input
    const nodes = choice.order === "reverse_chronological" ? [...edge.nodes].reverse() : edge.nodes
    const { start, end } = windowOf(
        nodes.map((node) => node.id),
        choice,
    )
    const shown = nodes.slice(start, end)
    const data = shown.map((node) => project(node, selection, input.links))
    const first = shown[0]
    const last = shown.at(-1)
    const summary = edge.summary && choice.summary && choice.summary !== "false" ? { summary: edge.summary } : {}
    if (!first || !last) return { data, ...summary }
    const before = cursorOf(first.id)
    const after = cursorOf(last.id)
    return {
        data,
        paging: {
            cursors: { before, after },
            ...(end < nodes.length ? { next: linkOf(input, "after", after) } : {}),
            ...(start > 0 ? { previous: linkOf(input, "before", before) } : {}),
        },
        ...summary,
    }
}

const picked = (value: unknown, selection: Selection | null): unknown => {
    if (selection === null) return value
    if (Array.isArray(value)) return value.map((item: unknown) => picked(item, selection))
    if (!isRecord(value)) return value
    if (Array.isArray(value.data)) return { ...value, data: value.data.map((item: unknown) => picked(item, selection)) }
    // Graph answers `picture{url}` as `picture: {data: {url}}`.
    if (isRecord(value.data)) return { ...value, data: picked(value.data, selection) }
    const kept = selection.filter((field) => value[field.name] !== undefined)
    const entries = kept.map((field) => [field.alias, picked(value[field.name], field.children)])
    return value.id === undefined ? Object.fromEntries(entries) : { id: value.id, ...Object.fromEntries(entries) }
}

const expanded = (node: GraphNode, field: FieldSelection, links: LinkBase): unknown => {
    const load = node.edges?.[field.name]
    if (!load) return undefined
    const edge = load(field.modifiers)
    const page = pageOf({
        edge,
        choice: field.modifiers,
        selection: field.children,
        path: `/${node.id}/${field.name}`,
        links,
    })
    const empty = Array.isArray(page.data) && page.data.length === 0 && page.summary === undefined
    return empty ? undefined : page
}

const valueOf = (node: GraphNode, field: FieldSelection, links: LinkBase): unknown => {
    if (node.edges && field.name in node.edges) return expanded(node, field, links)
    if (!(field.name in node.fields)) throw badParameter(`Tried accessing nonexisting field (${field.name}).`)
    const value = node.fields[field.name]
    return value === null || value === undefined ? undefined : picked(value, field.children)
}

/** One object with the fields asked for, or its default ones; `id` always stands. */
export const project = (node: GraphNode, selection: Selection | null, links: LinkBase): Record<string, unknown> => {
    const asked = selection ?? node.defaults.map((name) => ({ name, alias: name, modifiers: {}, children: null }))
    const found: Record<string, unknown> = {}
    for (const field of asked) {
        const value = valueOf(node, field, links)
        if (value !== undefined) found[field.alias] = value
    }
    return { ...found, id: node.id }
}

/** The answer of a read of one object, with the `fields` of the call. */
export const readNode = (call: GraphCall, node: GraphNode): Record<string, unknown> =>
    project(node, parseFields(textOf(call.params, "fields")), {
        origin: call.context.origin,
        params: {},
    })

/** The answer of a read of a connection, with `fields`, `limit`, the cursors, `order` and `summary` of the call. */
export const readEdge = (call: GraphCall, edge: GraphEdge): Record<string, unknown> => {
    const choice: Record<string, string> = {}
    for (const name of ["limit", "after", "before", "order", "summary"]) {
        const value = textOf(call.params, name)
        if (value !== null) choice[name] = value
    }
    return pageOf({
        edge,
        choice,
        selection: parseFields(textOf(call.params, "fields")),
        path: `/${call.segments.join("/")}`,
        links: { origin: call.context.origin, params: call.params },
    })
}
