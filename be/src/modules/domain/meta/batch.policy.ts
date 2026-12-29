import { isRecord, eachInOrder } from "@modules/platform/primitives"
import { badParameter } from "./errors.policy"
import type { GraphMethod, GraphParams } from "./graph.contracts"
import { segmentsOf, structured, textOf } from "./request.policy"

const MAX_OPERATIONS = 50
/** A `{result=name:$.path}` reference; no nested quantifier. */
const REFERENCE = /\{result=([\w-]+):\$\.([^}]*)\}/g

/** One operation of a batch, its references still unfilled. */
export interface BatchOperation {
    /** HTTP verb the caller gave, upper-cased; GET when the entry has none. */
    readonly method: GraphMethod
    /** The caller's `relative_url`: path and query, references not yet filled. */
    readonly url: string
    /** Form-encoded parameters of the entry; empty when it sends none. */
    readonly body: string
    /** Label under which later entries read this answer with `{result=...}`. */
    readonly name: string | null
    /** The caller's `omit_response_on_success`; null when not given, so the default applies. */
    readonly omit: boolean | null
    /** Access token of this entry alone, in place of the batch call's. */
    readonly token: string | null
}

/** One header of a batch answer. */
export interface BatchHeader {
    /** Header name as written on the wire. */
    readonly name: string
    /** Header text as written on the wire. */
    readonly value: string
}

/** The answer of one operation on the wire, or null when it is left out. */
export interface BatchItem {
    /** HTTP status of the operation. */
    readonly code: number
    /** Response headers, as a name and value list. */
    readonly headers: ReadonlyArray<BatchHeader>
    /** The answer encoded as a JSON string, as Graph sends it. */
    readonly body: string
}

/** What one operation came to. */
export interface BatchAnswer {
    /** HTTP status the operation produced. */
    readonly status: number
    /** The answer before it is encoded to text. */
    readonly body: unknown
}

const operationOf = (value: unknown): BatchOperation => {
    if (!isRecord(value)) throw badParameter("Each batch entry must be an object.")
    const method = (textOf(value, "method") ?? "GET").toUpperCase()
    const url = textOf(value, "relative_url")
    if ((method !== "GET" && method !== "POST" && method !== "DELETE") || url === null)
        throw badParameter("Each batch entry needs a method and a relative_url.")
    const omit = value.omit_response_on_success
    return {
        method,
        url,
        body: textOf(value, "body") ?? "",
        name: textOf(value, "name"),
        omit: typeof omit === "boolean" ? omit : null,
        token: textOf(value, "access_token"),
    }
}

/** The operations of the `batch` parameter; more than fifty are refused. */
export const batchOperations = (params: GraphParams): Array<BatchOperation> => {
    const list = structured(params, "batch")
    if (!Array.isArray(list) || list.length === 0) throw badParameter("batch must be a list of operations.")
    // The code of an over-long batch is a guess.
    if (list.length > MAX_OPERATIONS)
        throw badParameter(`Too many requests in batch. The maximum is ${MAX_OPERATIONS}.`)
    return list.map((entry: unknown) => operationOf(entry))
}

const childrenOf = (value: unknown): Array<unknown> => {
    if (Array.isArray(value)) return value.map((item: unknown) => item)
    return isRecord(value) ? Object.values(value) : []
}

const childOf = (value: unknown, part: string): unknown => {
    if (Array.isArray(value)) return value.find((_item, index) => String(index) === part)
    return isRecord(value) ? value[part] : undefined
}

const walk = (value: unknown, parts: ReadonlyArray<string>): Array<string> => {
    const [part, ...rest] = parts
    if (part === undefined) return typeof value === "string" || typeof value === "number" ? [String(value)] : []
    if (part === "*") return childrenOf(value).flatMap((one) => walk(one, rest))
    return walk(childOf(value, part), rest)
}

/** Fills the references with the results so far; several matches join with commas, none is refused. */
export const filled = (text: string, results: ReadonlyMap<string, unknown>): string =>
    text.replaceAll(REFERENCE, (_whole, name: string, path: string) => {
        const found = walk(results.get(name), path.split("."))
        if (found.length === 0) throw badParameter(`The batch reference {result=${name}:$.${path}} has no value.`)
        return found.join(",")
    })

/** The texts of one operation a reference can stand in, decoded. */
const textsOf = (operation: BatchOperation): Array<string> => {
    const [path = "", query = ""] = operation.url.split("?")
    return [path, ...new URLSearchParams(query).values(), ...new URLSearchParams(operation.body).values()]
}

/** Whether another operation reads the result of this name. */
const referenced = (operations: ReadonlyArray<BatchOperation>, name: string): boolean =>
    operations.some((one) => textsOf(one).some((text) => text.includes(`{result=${name}:`)))

/** Runs one filled operation; its own token is on `operation`. */
export type BatchRun = (operation: BatchOperation, segments: Array<string>, params: GraphParams) => Promise<BatchAnswer>

/** What the caller of `runBatch` gives. */
export interface BatchParams {
    /** Parsed entries of the `batch` parameter, in the caller's order, at most fifty. */
    readonly operations: ReadonlyArray<BatchOperation>
    /** Runs one filled operation. */
    readonly run: BatchRun
}

/** Runs the operations in order. A successful one that others read is left out unless it asks to be kept. */
export const runBatch = async ({ operations, run }: BatchParams): Promise<Array<BatchItem | null>> => {
    const results = new Map<string, unknown>()
    const items: Array<BatchItem | null> = []
    await eachInOrder(operations, async (operation) => {
        const [path = "", query = ""] = operation.url.split("?")
        const pairs = [...new URLSearchParams(query), ...new URLSearchParams(operation.body)]
        const params = Object.fromEntries(pairs.map(([key, value]) => [key, filled(value, results)]))
        const { status, body } = await run(operation, segmentsOf(filled(path, results)), params)
        const ok = status < 300
        if (ok && operation.name !== null) results.set(operation.name, body)
        const omit = operation.omit ?? (operation.name !== null && referenced(operations, operation.name))
        items.push(
            ok && omit
                ? null
                : {
                      code: status,
                      headers: [{ name: "Content-Type", value: "application/json; charset=UTF-8" }],
                      body: JSON.stringify(body),
                  },
        )
    })
    return items
}
