import type {
    SchemaField,
    ActionOption,
    ActionProblem,
    ActionValue,
    ActionValues,
    SimulationActionBody,
} from "@/modules/types"
import { momentOf } from "./moment"
import { textOf } from "./values"

/** Required texts that may still be empty: a transfer without words, an emptied cell, an empty file. */
const MAY_BE_EMPTY: ReadonlySet<string> = new Set(["content", "value", "text"])

/** What a person who refuses does not have to say: who they are and what they hand over. */
const ONLY_WHEN_ALLOWED: ReadonlySet<string> = new Set(["profileId", "pageIds", "scopes"])

/** True when a picture goes with the message, by a switch of its own or by the kind of message. */
const hasPicture = (values: ActionValues): boolean => values.image === "true" || values.kind === "image"

/** Whether the choices made so far leave a field anything to say. */
const isShown = (field: SchemaField, values: ActionValues): boolean => {
    if (values.allow === "false" && ONLY_WHEN_ALLOWED.has(field.name)) return false
    if (field.kind === "picture") return hasPicture(values)
    return !(field.name === "text" && values.kind === "location")
}

/** The fields to draw and to send now. */
export const shownFields = (fields: ReadonlyArray<SchemaField>, values: ActionValues): ReadonlyArray<SchemaField> =>
    fields.filter((field) => isShown(field, values))

/** What the schema leaves open and the vendor still asks for: the words of a message without a picture, who signs in, when a new event is. */
const isNeeded = (field: SchemaField, values: ActionValues): boolean => {
    if (field.isRequired) return !MAY_BE_EMPTY.has(field.name)
    if (field.name === "text" && "image" in values) return !hasPicture(values)
    if (field.name === "text" && "kind" in values) return values.kind === "text"
    if (field.name === "profileId" || field.name === "scopes") return values.allow === "true"
    return field.kind === "moment" && values.eventId === ""
}

const numberProblem = (field: SchemaField, typed: string): ActionProblem | undefined => {
    const value = Number(typed)
    if (!Number.isInteger(value)) return "notANumber"
    if (field.minimum !== undefined && value < field.minimum) return "tooSmall"
    return field.maximum !== undefined && value > field.maximum ? "tooLarge" : undefined
}

/** A time that cannot be read, or an end that does not fit its start: both are days or both are instants. */
const momentProblem = (typed: string, typedStart: string): ActionProblem | undefined => {
    const moment = momentOf(typed)
    if (moment === undefined) return "notATime"
    const start = momentOf(typedStart)
    if (start === undefined) return undefined
    if (start.includes("T") !== moment.includes("T")) return "mixedTimes"
    return Date.parse(moment) < Date.parse(start) ? "endBeforeStart" : undefined
}

/** How large a file may be, in megabytes, when it travels as base64 text of at most `length` characters. */
export const megabytesOf = (length: number): number => Math.round((length * 3) / 4 / 1_048_576)

const filledProblem = (field: SchemaField, typed: string, values: ActionValues): ActionProblem | undefined => {
    if (field.kind === "number") return numberProblem(field, typed)
    if (field.kind === "moment") return momentProblem(typed, field.name === "end" ? textOf(values.start) : "")
    if (field.maxLength === undefined || typed.length <= field.maxLength) return undefined
    return field.kind === "picture" ? "tooBig" : "tooLong"
}

/** Why one field is not accepted, or nothing when it is. */
export const problemOf = (
    field: SchemaField,
    values: ActionValues,
    options: ReadonlyArray<ActionOption>,
): ActionProblem | undefined => {
    const value = values[field.name] ?? ""
    const isEmpty = value.length === 0 || (typeof value === "string" && value.trim() === "")
    if (!isEmpty) return filledProblem(field, textOf(value), values)
    if (!isNeeded(field, values)) return undefined
    if (field.source === "" || options.length > 0) return "required"
    // a sign-in page that names no permission asks for all of them: there is nothing to tick and nothing missing
    return field.kind === "sources" ? undefined : "nothingToChoose"
}

/** The part of the request one field makes; a field with nothing to say makes none. */
const sentPart = ({ name, kind, isRequired }: SchemaField, value: ActionValue): SimulationActionBody => {
    // no permission at all is never an answer; no Page is one, since a list left out means every Page
    if (typeof value !== "string") return name === "scopes" && value.length === 0 ? {} : { [name]: value }
    if (kind === "switch") return { [name]: value === "true" }
    if (value.trim() === "" && !(isRequired && kind !== "number")) return {}
    if (kind === "number") return { [name]: Number(value) }
    return { [name]: kind === "moment" ? (momentOf(value) ?? value) : value }
}

/** The request an accepted form makes: hidden fields and empty optional ones are left out. */
export const bodyOf = (fields: ReadonlyArray<SchemaField>, values: ActionValues): SimulationActionBody =>
    shownFields(fields, values).reduce<SimulationActionBody>(
        (body, field) => ({ ...body, ...sentPart(field, values[field.name] ?? "") }),
        {},
    )
