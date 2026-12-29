import type { SimulationHeaders } from "@/modules/types"

/** What a webhook says about itself, read from the bytes that were sent; a fact it does not carry is an empty string. */
export interface WebhookFacts {
    /** The words a person wrote. */
    readonly text: string
    /** An amount of money in whole dong. */
    readonly amount: string
    /** The id the vendor gives the person this app knows them by. */
    readonly personId: string
    /** The name the vendor gives with that person, when it gives one. */
    readonly personName: string
    /** The lead form that was filled in. */
    readonly formId: string
    /** The calendar a notice is about. */
    readonly calendarId: string
    /** The channel the app opened. */
    readonly channel: string
    /** What a change of a Page is about and what happened to it, as `comment_add`. */
    readonly change: string
}

const at = (value: unknown, path: ReadonlyArray<string | number>): unknown =>
    path.reduce<unknown>((found, key) => {
        if (Array.isArray(found)) return typeof key === "number" ? found[key] : undefined
        return typeof found === "object" && found !== null ? new Map(Object.entries(found)).get(String(key)) : undefined
    }, value)

const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "")

const parsed = (body: string): unknown => {
    try {
        return JSON.parse(body)
    } catch {
        return undefined
    }
}

/** The first fact a list of places holds. */
const first = (body: unknown, places: ReadonlyArray<ReadonlyArray<string | number>>): string =>
    places.map((place) => text(at(body, place))).find((each) => each !== "") ?? ""

const CHANGE = ["entry", 0, "changes", 0, "value"] as const
const MESSAGE = ["entry", 0, "messaging", 0] as const

const calendarOf = (address: string): string => {
    const [, id = ""] = /\/calendars\/([^/]+)\/events/.exec(address) ?? []
    return decodeURIComponent(id)
}

/** The facts of one webhook of any of the vendors. */
export const factsOf = (body: string, headers: SimulationHeaders): WebhookFacts => {
    const read = parsed(body)
    return {
        text: first(read, [
            ["content"],
            ["payload", "content"],
            ["message", "text"],
            ["message", "caption"],
            ["callback_query", "data"],
            [...MESSAGE, "message", "text"],
            [...CHANGE, "message"],
            [...CHANGE, "text"],
        ]),
        amount: first(read, [["transferAmount"]]),
        personId: first(read, [
            [...MESSAGE, "sender", "id"],
            [...CHANGE, "from", "id"],
            ["sender", "id"],
            ["follower", "id"],
        ]),
        personName: first(read, [
            [...CHANGE, "from", "name"],
            [...CHANGE, "from", "username"],
            ["message", "from", "first_name"],
            ["callback_query", "from", "first_name"],
            ["my_chat_member", "from", "first_name"],
        ]),
        formId: first(read, [[...CHANGE, "form_id"]]),
        calendarId: calendarOf(headers["x-goog-resource-uri"] ?? ""),
        channel: headers["x-goog-channel-id"] ?? "",
        change: [at(read, [...CHANGE, "item"]), at(read, [...CHANGE, "verb"])]
            .map((each) => text(each))
            .filter((each) => each !== "")
            .join("_"),
    }
}
