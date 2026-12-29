import type { SchemaField, ActionOption, ActionValue, ActionValues, SimulationAction } from "@/modules/types"
import { typedMoment } from "./moment"
import { optionsOf, PROFILES_SOURCE, type ActionData } from "./sources"

const HOUR = 3_600_000

/** What the first look of a form is made from, beside the action itself. */
export interface ActionStart extends ActionData {
    /** The person played now, or an empty string. */
    readonly profileId: string
    /** The simulated time. */
    readonly now: string
}

/** The one text of a value; a list has none. */
export const textOf = (value: ActionValue | undefined): string => (typeof value === "string" ? value : "")

/** The next full hour after `now`, and later ones: a new appointment lies ahead of the simulated time. */
const hoursAhead = (now: string, count: number): string => {
    const at = Date.parse(now)
    return Number.isNaN(at) ? "" : typedMoment(new Date((Math.floor(at / HOUR) + count) * HOUR).toISOString())
}

const plainStart = (field: SchemaField, example: unknown, now: string): string => {
    if (field.kind === "picture") return ""
    if (field.kind === "moment") return hoursAhead(now, field.name === "end" ? 2 : 1)
    if (typeof example === "string" || typeof example === "number" || typeof example === "boolean") {
        // an optional switch or choice starts at what the action does by itself, not at the example's own story
        return field.isRequired || field.fallback === "" ? String(example) : field.fallback
    }
    if (field.kind === "switch" && field.fallback === "") return "false"
    return field.fallback
}

/** What a source falls back on: the person played, else the first thing there is; a choice under another may stay open. */
const usualChoice = (field: SchemaField, options: ReadonlyArray<ActionOption>, profileId: string): string => {
    if (options.some((each) => field.source === PROFILES_SOURCE && each.value === profileId)) return profileId
    return field.isRequired || !field.source.includes(".") ? (options[0]?.value ?? "") : ""
}

const sourceStart = (
    field: SchemaField,
    options: ReadonlyArray<ActionOption>,
    example: unknown,
    profileId: string,
): string => {
    // an example's id is used only when it is really there: some are sentences
    const isReal = field.source !== PROFILES_SOURCE && options.some((each) => each.value === example)
    return isReal && typeof example === "string" ? example : usualChoice(field, options, profileId)
}

const startOf = (
    field: SchemaField,
    fields: ReadonlyArray<SchemaField>,
    values: ActionValues,
    example: unknown,
    start: ActionStart,
): ActionValues => {
    const { name, kind } = field
    if (kind !== "source" && kind !== "sources") return { [name]: plainStart(field, example, start.now) }
    const options = optionsOf(field, fields, values, start)
    if (kind === "sources") return { [name]: options.map((each) => each.value) }
    return { [name]: sourceStart(field, options, example, start.profileId) }
}

/** The form as it opens: the example where it is real, else the first thing there is, and every tick set. */
export const firstValues = (
    action: SimulationAction,
    fields: ReadonlyArray<SchemaField>,
    start: ActionStart,
): ActionValues =>
    fields.reduce<ActionValues>(
        (values, field) => ({ ...values, ...startOf(field, fields, values, action.example[field.name], start) }),
        {},
    )

/** The fields an existing thing fills in when it is chosen to be changed. */
const FILLED_BY: Readonly<Record<string, ReadonlyArray<string>>> = {
    eventId: ["summary", "start", "end"],
    commentId: ["message"],
}

const filledFrom = (
    chosen: SchemaField,
    option: ActionOption | undefined,
    fields: ReadonlyArray<SchemaField>,
): ActionValues => {
    const names = FILLED_BY[chosen.name] ?? []
    return Object.fromEntries(
        fields.flatMap((field) => {
            const value = option?.item[field.name]
            if (!names.includes(field.name) || typeof value !== "string") return []
            return [[field.name, field.kind === "moment" ? typedMoment(value) : value] as const]
        }),
    )
}

const settledChoice = (
    field: SchemaField,
    value: ActionValue | undefined,
    offered: ReadonlyArray<ActionOption>,
    isUnderNewParent: boolean,
    profileId: string,
): ActionValues => {
    if (field.kind === "sources") {
        const all = offered.map((each) => each.value)
        return { [field.name]: isUnderNewParent ? all : all.filter((each) => (value ?? []).includes(each)) }
    }
    const isKept = offered.some((each) => each.value === value) || (value === "" && !field.isRequired)
    return { [field.name]: isKept ? textOf(value) : usualChoice(field, offered, profileId) }
}

/**
 * The form with only things that are still there: a choice that went away, or that lies under another parent than before,
 * starts again. `before` is the form the parents are compared with.
 */
export const settledValues = (
    fields: ReadonlyArray<SchemaField>,
    values: ActionValues,
    start: ActionStart,
    before: ActionValues = values,
): ActionValues =>
    fields.reduce<ActionValues>((settled, field) => {
        if (field.source === "") return settled
        const isUnderNewParent = fields.some(
            (other) =>
                other.source !== "" &&
                field.source.startsWith(`${other.source}.`) &&
                settled[other.name] !== before[other.name],
        )
        const offered = optionsOf(field, fields, settled, start)
        return {
            ...settled,
            ...settledChoice(field, settled[field.name], offered, isUnderNewParent, start.profileId),
        }
    }, values)

/** One field given another value. */
interface ActionChange {
    readonly name: string
    readonly value: ActionValue
}

/** The form after one field changed. Choosing an existing thing to change fills in what it already says. */
export const changedValues = (
    fields: ReadonlyArray<SchemaField>,
    values: ActionValues,
    change: ActionChange,
    start: ActionStart,
): ActionValues => {
    // a sticker is named by its id, so the words of another kind of message do not stay in its field
    const isStickerSwitch = change.name === "kind" && [change.value, values.kind].includes("sticker")
    const next: ActionValues = { ...values, ...(isStickerSwitch ? { text: "" } : {}), [change.name]: change.value }
    const changed = fields.find((field) => field.name === change.name)
    if (changed?.kind !== "source") return next
    const chosen = optionsOf(changed, fields, next, start).find((each) => each.value === change.value)
    return settledValues(fields, { ...next, ...filledFrom(changed, chosen, fields) }, start, values)
}
