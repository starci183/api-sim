import { commaList, idTest, isWithin, pickedMembers, positiveWhole } from "@modules/platform/primitives"
import { momentOf } from "./sapo-format.policy"

/** A record a list can be cut from. */
export interface SapoRecord {
    /** Its number. */
    readonly id: number
    /** When it was made. */
    readonly created_on: string
    /** When it changed. */
    readonly modified_on: string
}

/** The page when none is asked. */
export const PAGE_DEFAULT = 50

/** The largest page. */
export const PAGE_MAX = 250

/** True when the instant lies within `<name>_min` and `<name>_max`, where given. */
export const inRange = (query: URLSearchParams, name: string, at: string): boolean => {
    const bound = (end: "min" | "max"): number => momentOf(query.get(`${name}_${end}`) ?? "")
    return isWithin(Date.parse(at), bound("min"), bound("max"))
}

/** `ids`, `since_id` and the two time ranges a list takes. */
export const matching = <T extends SapoRecord>(items: ReadonlyArray<T>, query: URLSearchParams): Array<T> => {
    const isWanted = idTest(commaList(query.get("ids")), positiveWhole(query.get("since_id")) ?? 0)
    const times = ["created", "modified"] as const
    return items.filter(
        (item) => isWanted(item.id) && times.every((time) => inRange(query, `${time}_on`, item[`${time}_on`])),
    )
}

/** Only the members `fields` names; all of them without it. */
export const picked = (record: object, query: URLSearchParams): object =>
    pickedMembers(record, commaList(query.get("fields")))

/** The page of `limit` records, newest first, or by rising id after `since_id`; cut to the fields asked for. */
export const listed = <T extends SapoRecord>(items: ReadonlyArray<T>, query: URLSearchParams): Array<object> => {
    const limit = Math.min(positiveWhole(query.get("limit")) ?? PAGE_DEFAULT, PAGE_MAX)
    const start = ((positiveWhole(query.get("page")) ?? 1) - 1) * limit
    const order = query.has("since_id")
        ? (left: T, right: T): number => left.id - right.id
        : (left: T, right: T): number =>
              Date.parse(right.created_on) - Date.parse(left.created_on) || right.id - left.id
    return matching(items, query)
        .sort(order)
        .slice(start, start + limit)
        .map((item) => picked(item, query))
}
