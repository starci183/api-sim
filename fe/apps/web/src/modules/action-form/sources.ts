import type { SchemaField, ActionOption, ActionValues, SimulationProfile } from "@/modules/types"

type Item = Readonly<Record<string, unknown>>

/** What the choices of a source are read from. */
export interface ActionData {
    /** The vendor's own data, `state` of its view. */
    readonly state: unknown
    readonly profiles: ReadonlyArray<SimulationProfile>
}

/** The source that lists the people of the simulator. */
export const PROFILES_SOURCE = "profiles"

/** One thing met on the way down a path, with each list element above it under the path of its list. */
interface Found {
    readonly value: unknown
    readonly above: Readonly<Record<string, Item>>
}

const isItem = (value: unknown): value is Item => typeof value === "object" && value !== null && !Array.isArray(value)

const textIn = (item: Item, key: string): string => {
    const value = item[key]
    return typeof value === "string" ? value : ""
}

/** Where a thing keeps its own name, in the order they are tried. */
const NAME_KEYS: ReadonlyArray<string> = ["name", "summary", "title", "message", "text"]

/** The chat these messages lie in is with the person of the form. */
const isOwnChat = (above: Found["above"], values: ActionValues): boolean =>
    above.conversations?.profileId === values.profileId

/** Which things of a list can still be chosen, by themselves and what they lie in; a list that is not here offers all it holds. */
const CAN_BE_CHOSEN: ReadonlyMap<string, (item: Item, above: Found["above"], values: ActionValues) => boolean> =
    new Map(
        Object.entries({
            posts: (post: Item) => post.status === "published",
            files: (file: Item) => file.trashed !== true,
            "calendars.events": (event: Item) => event.status !== "cancelled",
            publishes: (publish: Item) =>
                ["PROCESSING_UPLOAD", "PROCESSING_DOWNLOAD", "SEND_TO_USER_INBOX"].includes(textIn(publish, "status")),
            templateMessages: (message: Item) => message.deliveredAt === null,
            // a person answers only what the account sent to them, and once
            "conversations.messages": (message: Item, above: Found["above"], values: ActionValues) =>
                message.kind === "request" && textIn(message, "answeredAt") === "" && isOwnChat(above, values),
            "conversations.messages.buttons": (button: Item, above: Found["above"], values: ActionValues) =>
                textIn(button, "type").startsWith("oa.query.") && isOwnChat(above, values),
            // KiotViet: a cancelled invoice stays cancelled, and only a draft or a travelling order can be completed
            invoices: (invoice: Item) => invoice.status !== 2,
            // KiotViet counts the states of an order; at Haravan and Sapo nothing more is done to a cancelled one
            orders: (order: Item) =>
                typeof order.status === "number"
                    ? order.status === 1 || order.status === 2
                    : (order.cancelled_at ?? order.cancelled_on ?? null) === null,
            // the private chat of a person is what an open choice means
            "bots.chats": (chat: Item) => chat.type === "group",
            "bots.chats.messages": (message: Item) => message.service === null,
            "bots.chats.messages.buttons": (button: Item, above: Found["above"]) =>
                button.kind === "callback" && above["bots.chats"]?.botStatus === "member",
        }),
    )

/** What a list means while nothing of it is chosen, where that is not all of it. */
const MEANT_WHEN_OPEN: ReadonlyMap<string, (parent: Item | undefined, values: ActionValues) => boolean> = new Map([
    ["bots.chats", (chat, values) => chat !== undefined && chat.profileId === values.profileId],
])

const stepInto = (found: Found, key: string, path: string): ReadonlyArray<Found> => {
    if (!isItem(found.value)) return []
    const next = found.value[key]
    if (!Array.isArray(next)) return next === undefined ? [] : [{ value: next, above: found.above }]
    return next.map((each: unknown) => ({
        value: each,
        above: isItem(each) ? { ...found.above, [path]: each } : found.above,
    }))
}

/** Everything a dot path leads to; the lists on the way are all walked. */
const walk = (state: unknown, source: string): ReadonlyArray<Found> => {
    const keys = source.split(".")
    return keys.reduce<ReadonlyArray<Found>>(
        (found, key, index) => found.flatMap((each) => stepInto(each, key, keys.slice(0, index + 1).join("."))),
        [{ value: state, above: {} }],
    )
}

/** The id of a thing: a text, or the number a vendor counts its records with. */
const idOf = (item: Item): string => (typeof item.id === "number" ? String(item.id) : textIn(item, "id"))

/** A thing with an id, or a plain text such as a scope or the title of a tab. */
const optionOf = (value: unknown): ActionOption | undefined => {
    if (typeof value === "string") return { value, name: value, profileId: "", at: "", item: {} }
    if (!isItem(value) || idOf(value) === "") return undefined
    const id = idOf(value)
    const account = [textIn(value, "bank"), textIn(value, "accountNumber")].filter((each) => each !== "").join(" ")
    const name = NAME_KEYS.map((key) => textIn(value, key)).find((each) => each !== "")
    return {
        value: id,
        name: account === "" ? (name ?? id) : account,
        profileId: textIn(value, "profileId"),
        at: textIn(value, "at"),
        item: value,
    }
}

/** True when the thing lies under what the other fields of the form chose: the events of the chosen calendar. */
const isUnderChoice = (
    found: Found,
    field: SchemaField,
    fields: ReadonlyArray<SchemaField>,
    values: ActionValues,
): boolean =>
    fields.every((other) => {
        const isParent = other.source !== "" && field.source.startsWith(`${other.source}.`)
        const value = values[other.name]
        const chosen = typeof value === "string" ? value : ""
        if (!isParent) return true
        const parent = found.above[other.source]
        if (chosen === "") return MEANT_WHEN_OPEN.get(other.source)?.(parent, values) ?? true
        return parent !== undefined && textIn(parent, "id") === chosen
    })

/** What a source field can name now, each value once, in the order the vendor lists it. */
export const optionsOf = (
    field: SchemaField,
    fields: ReadonlyArray<SchemaField>,
    values: ActionValues,
    data: ActionData,
): ReadonlyArray<ActionOption> => {
    if (field.source === "") return []
    if (field.source === PROFILES_SOURCE) {
        return data.profiles.map((each) => ({ value: each.id, name: each.name, profileId: each.id, at: "", item: {} }))
    }
    const canBeChosen = CAN_BE_CHOSEN.get(field.source)
    const options = walk(data.state, field.source)
        .filter((each) => isUnderChoice(each, field, fields, values))
        .filter(
            (each) => canBeChosen === undefined || (isItem(each.value) && canBeChosen(each.value, each.above, values)),
        )
        .flatMap((each) => optionOf(each.value) ?? [])
    return [...new Map(options.map((each) => [each.value, each] as const)).values()]
}
