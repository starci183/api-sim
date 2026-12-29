import { commaList, idTest, isWithin, pickedMembers, positiveWhole } from "@modules/platform/primitives"

/** A record a list can be cut from. */
export interface HaravanRecord {
    /** Its number. */
    readonly id: number
    /** When it was made. */
    readonly created_at: string
    /** When it changed. */
    readonly updated_at: string
}

/** The largest page, and the page when none is asked. */
export const PAGE_MAX = 50

/** `ids`, `since_id` and the two time ranges every list takes. */
export const matching = <T extends HaravanRecord>(items: ReadonlyArray<T>, query: URLSearchParams): Array<T> => {
    const isWanted = idTest(commaList(query.get("ids")), positiveWhole(query.get("since_id")) ?? 0)
    return items.filter((item) => isWanted(item.id) && isListedIn(query, item))
}

const isListedIn = (query: URLSearchParams, item: HaravanRecord): boolean =>
    inRange(query, "created_at", item.created_at) && inRange(query, "updated_at", item.updated_at)

/** True when the instant lies within `<name>_min` and `<name>_max`, where given. */
export const inRange = (query: URLSearchParams, name: string, at: string): boolean =>
    isWithin(Date.parse(at), Date.parse(query.get(`${name}_min`) ?? ""), Date.parse(query.get(`${name}_max`) ?? ""))

const newestFirst = (left: HaravanRecord, right: HaravanRecord): number =>
    Date.parse(right.created_at) - Date.parse(left.created_at) || right.id - left.id

/** `order` as `created_at asc|desc` or `updated_at asc|desc`; with `since_id` and no order, the ids rise. */
const sorted = <T extends HaravanRecord>(items: Array<T>, query: URLSearchParams): Array<T> => {
    const [field = "", direction = "asc"] = (query.get("order") ?? "").split(" ")
    if (field === "created_at" || field === "updated_at") {
        const sign = direction === "desc" ? -1 : 1
        return items.sort((left, right) => sign * (Date.parse(left[field]) - Date.parse(right[field])))
    }
    return items.sort(query.has("since_id") ? (left, right) => left.id - right.id : newestFirst)
}

/** The page of `limit` records a query asks for, `page` counting from 1. */
export const pageOf = <T>(items: ReadonlyArray<T>, query: URLSearchParams): Array<T> => {
    const limit = Math.min(positiveWhole(query.get("limit")) ?? PAGE_MAX, PAGE_MAX)
    const start = ((positiveWhole(query.get("page")) ?? 1) - 1) * limit
    return items.slice(start, start + limit)
}

/** Only the members `fields` names; all of them without it. */
export const picked = (record: object, query: URLSearchParams): object =>
    pickedMembers(record, commaList(query.get("fields")))

/** The records of one page, filtered, ordered and cut to the fields asked for. */
export const listed = <T extends HaravanRecord>(items: ReadonlyArray<T>, query: URLSearchParams): Array<object> =>
    pageOf(sorted(matching(items, query), query), query).map((item) => picked(item, query))
