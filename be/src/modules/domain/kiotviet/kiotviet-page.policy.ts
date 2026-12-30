/** The paging, ordering and filtering every list of the API shares. */

const PAGE_DEFAULT = 20
const PAGE_MAX = 100

/** One row of a list, as the API shows it. */
export type KiotVietRow = Readonly<Record<string, unknown>>

/** One page of a list. */
export interface KiotVietPage {
    /** How many rows the list holds. */
    readonly total: number
    /** How many a page holds. */
    readonly pageSize: number
    /** The rows of this page. */
    readonly data: ReadonlyArray<KiotVietRow>
}

const whole = (text: string | null, otherwise: number): number => {
    const value = Number(text ?? "")
    return Number.isInteger(value) && value >= 0 && text !== "" && text !== null ? value : otherwise
}

/**
 * The values of an array parameter, however it is written: `a=1&a=2`, `a[]=1`, `a=[1,2]` or `a=1,2`. The page does not
 * say how arrays travel, so all are read.
 */
export const listOf = (query: URLSearchParams, name: string): Array<string> =>
    [...query.getAll(name), ...query.getAll(`${name}[]`)]
        .flatMap((value) => value.replaceAll(/[[\]\s]/g, "").split(","))
        .filter((value) => value !== "")

const textOf = (value: unknown): string =>
    typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : ""

const compare = (left: unknown, right: unknown): number => {
    if (typeof left === "number" && typeof right === "number") return left - right
    return textOf(left).localeCompare(textOf(right), "vi")
}

/** The rows after `lastModifiedFrom`, ordered by `orderBy`, cut to the page `currentItem` and `pageSize` name. */
export const pageOf = (rows: ReadonlyArray<KiotVietRow>, query: URLSearchParams): KiotVietPage => {
    const since = Date.parse(query.get("lastModifiedFrom") ?? "")
    const changed = (row: KiotVietRow): number => Date.parse(String(row.modifiedDate ?? row.createdDate))
    const kept = Number.isNaN(since) ? [...rows] : rows.filter((row) => changed(row) >= since)
    const by = query.get("orderBy")
    if (by) {
        const sign = query.get("orderDirection")?.toLowerCase() === "desc" ? -1 : 1
        kept.sort((left, right) => sign * compare(left[by], right[by]))
    }
    const size = Math.min(whole(query.get("pageSize"), PAGE_DEFAULT) || PAGE_DEFAULT, PAGE_MAX)
    const from = whole(query.get("currentItem"), 0)
    return { total: kept.length, pageSize: size, data: kept.slice(from, from + size) }
}
