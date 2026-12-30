import { isRecord } from "@modules/platform/primitives"
import type { DynamicsValue } from "./dynamics365.contracts"
import { badRequest } from "./dynamics365-answer.policy"

/** Where the next page starts, and for change tracking the changes the pages cover. */
export interface DynamicsCursor {
    /** The sort key of the last record sent: its values, then its id. */
    readonly after?: ReadonlyArray<DynamicsValue> | undefined
    /** Change tracking: changes after this number. */
    readonly since?: number | undefined
    /** Change tracking: changes up to this number. */
    readonly until?: number | undefined
    /** Delta token: the simulated instant it was issued, in milliseconds. */
    readonly at?: number | undefined
}

/** The opaque text of a `$skiptoken` or a `$deltatoken`. */
export const tokenText = (cursor: DynamicsCursor): string => Buffer.from(JSON.stringify(cursor)).toString("base64url")

const isValue = (value: unknown): value is DynamicsValue => value === null || typeof value !== "object"

const numberIn = (value: unknown): number | undefined => (typeof value === "number" ? value : undefined)

/** A token the server issued, read back; anything else is refused. */
export const cursorOf = async (option: string, text: string | undefined): Promise<DynamicsCursor | null> => {
    if (text === undefined) return null
    const [read] = await Promise.allSettled([new Response(Buffer.from(text, "base64url")).json()])
    const value: unknown = read.status === "fulfilled" ? read.value : undefined
    if (!isRecord(value)) throw badRequest(`The ${option} is not one this server issued.`)
    return {
        after: Array.isArray(value.after) && value.after.every(isValue) ? value.after : undefined,
        since: numberIn(value.since),
        until: numberIn(value.until),
        at: numberIn(value.at),
    }
}

/** A link to the same query with one token option set; the other token is left out. */
export const linkWith = (address: string, query: URLSearchParams, option: string, token: string): string => {
    const kept = [...query].filter(([name]) => name !== "$skiptoken" && name !== "$deltatoken")
    const written = [...kept, [option, token]].map(
        ([name = "", value = ""]) => `${name}=${encodeURIComponent(value).replaceAll("%2C", ",")}`,
    )
    return `${address}?${written.join("&")}`
}
