import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { MetaState, MetaToken } from "./meta.contracts"

/** One field asked for, with its `.modifier(value)` parts and its `{…}` sub-fields. */
export interface FieldSelection {
    /** Field or edge as written in `fields`. */
    readonly name: string
    /** The key of the answer: the name, or what `.as()` says. */
    readonly alias: string
    /** Values of the `.modifier(value)` parts, by modifier name. */
    readonly modifiers: Readonly<Record<string, string>>
    /** Sub-fields asked in braces; null when none were written. */
    readonly children: Selection | null
}

/** A list of fields asked for. */
export type Selection = ReadonlyArray<FieldSelection>

/** The items of a connection before paging. */
export interface GraphEdge {
    /** Every item of the connection, before the page is cut. */
    readonly nodes: ReadonlyArray<GraphNode>
    /** The `summary` object, given when the call asks for it. */
    readonly summary?: Readonly<Record<string, unknown>>
}

/** Loads a connection; `modifiers` are `filter`, `order` and the like. */
export type EdgeLoader = (modifiers: Readonly<Record<string, string>>) => GraphEdge

/** One object of the graph: its fields, its connections and what it shows when nothing is asked. */
export interface GraphNode {
    /** Graph object id, answered as `id`. */
    readonly id: string
    /** Value by field name; undefined and null are left out of the answer. */
    readonly fields: Readonly<Record<string, unknown>>
    /** Connections of the object by edge name, loaded only when asked. */
    readonly edges?: Readonly<Record<string, EdgeLoader>>
    /** Field names answered when the call gives no `fields`. */
    readonly defaults: ReadonlyArray<string>
}

/** The parameters of a call, from the query and the body; JSON bodies keep their structure. */
export type GraphParams = Readonly<Record<string, unknown>>

/** The methods the Graph API knows. */
export type GraphMethod = "GET" | "POST" | "DELETE"

/** One call to the Graph API, alone or one operation of a batch. */
export interface GraphCall {
    /** HTTP verb of the call. */
    readonly method: GraphMethod
    /** The path without the version, split at `/`. */
    readonly segments: ReadonlyArray<string>
    /** Path, query and body parameters merged. */
    readonly params: GraphParams
    /** The token the call was authorised with; its scopes limit what it reads. */
    readonly token: MetaToken
    /** State, clock and webhook queue of the running simulator. */
    readonly context: SimulationContext<MetaState>
}

/** What the paging links are built from. */
export interface LinkBase {
    /** Scheme and host the paging links start with. */
    readonly origin: string
    /** Parameters of the current call, repeated in the links. */
    readonly params: GraphParams
}
