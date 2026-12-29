import type { SchemaField, ActionFieldKind, SimulationAction } from "@/modules/types"

type Schema = Readonly<Record<string, unknown>>

/** The mark of a field that names something the vendor already has. */
const SOURCE_MARK = "x-sim-source"

/** A text longer than this is a file written as text: a picture as a data URL. */
const PICTURE_LENGTH = 1_000_000

/** From this length on a text may hold paragraphs. */
const PROSE_LENGTH = 2000

/** Long texts by their limit that a person writes on one line: a title and the content of a cell. */
const ONE_LINE: ReadonlySet<string> = new Set(["summary", "value"])

const isSchema = (value: unknown): value is Schema =>
    typeof value === "object" && value !== null && !Array.isArray(value)

const numberIn = (schema: Schema, key: string): number | undefined => {
    const value = schema[key]
    return typeof value === "number" ? value : undefined
}

const textsIn = (value: unknown): ReadonlyArray<string> =>
    Array.isArray(value) ? value.filter((each: unknown) => typeof each === "string") : []

const sourceIn = (schema: unknown): string => {
    const mark = isSchema(schema) ? schema[SOURCE_MARK] : undefined
    return typeof mark === "string" ? mark : ""
}

/** True for a day or an instant, written as the union of the two. */
const isMoment = (schema: Schema): boolean =>
    Array.isArray(schema.anyOf) &&
    schema.anyOf.some((each: unknown) => isSchema(each) && (each.format === "date-time" || each.format === "date"))

const kindOfText = (name: string, schema: Schema): ActionFieldKind => {
    const longest = numberIn(schema, "maxLength") ?? 0
    if (longest > PICTURE_LENGTH) return "picture"
    return longest >= PROSE_LENGTH && !ONE_LINE.has(name) ? "prose" : "text"
}

const kindOf = (name: string, schema: Schema): ActionFieldKind => {
    if (schema.type === "array") return "sources"
    if (sourceIn(schema) !== "") return "source"
    if (textsIn(schema.enum).length > 0) return "choice"
    if (schema.type === "boolean") return "switch"
    if (schema.type === "integer" || schema.type === "number") return "number"
    return isMoment(schema) ? "moment" : kindOfText(name, schema)
}

/** The smallest number allowed; "above zero" of a whole number is one. */
const minimumOf = (schema: Schema): number | undefined => {
    const above = numberIn(schema, "exclusiveMinimum")
    if (above === undefined) return numberIn(schema, "minimum")
    return schema.type === "integer" ? above + 1 : above
}

const fallbackOf = (schema: Schema): string => {
    const value = schema.default
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : ""
}

const fieldOf = (name: string, schema: Schema, isRequired: boolean): SchemaField => ({
    name,
    kind: kindOf(name, schema),
    isRequired,
    choices: textsIn(schema.enum),
    source: sourceIn(schema.type === "array" ? schema.items : schema),
    fallback: fallbackOf(schema),
    minimum: minimumOf(schema),
    maximum: numberIn(schema, "maximum"),
    maxLength: numberIn(schema, "maxLength"),
})

/** The fields of an action in the order of its schema. */
export const fieldsOf = (action: Pick<SimulationAction, "input">): ReadonlyArray<SchemaField> => {
    const { properties } = action.input
    if (!isSchema(properties)) return []
    const required = textsIn(action.input.required)
    return Object.entries(properties).flatMap(([name, schema]) =>
        isSchema(schema) ? [fieldOf(name, schema, required.includes(name))] : [],
    )
}
