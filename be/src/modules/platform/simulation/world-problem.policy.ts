import type { WorldIssue } from "./world.schema"

/** What is wrong at one place of a file, as a stable code the screens put into words. */
export type WorldProblemCode =
    | "required"
    | "type"
    | "short"
    | "long"
    | "small"
    | "large"
    | "few"
    | "many"
    | "choice"
    | "form"
    | "unknown"
    | "version"
    | "double"
    | "no-person"
    | "no-picture"
    | "no-account"
    | "not-a-picture"
    | "too-heavy"
    | "too-small"
    | "too-large"
    | "time"
    | "future"
    | "place"
    | "empty"
    | "phone"
    | "balance"
    | "key"
    | "key-taken"
    | "shop-taken"

/** The numbers and words a sentence about a problem needs. */
export interface WorldProblemValues {
    readonly [name: string]: string | number
}

/** One mistake of a file, with the place it stands at. */
export interface WorldProblem {
    /** The place as a path, such as `shops[1].posts[0].on`; empty for the file itself. */
    readonly at: string
    /** What is wrong. */
    readonly code: WorldProblemCode
    /** The same in one English sentence. */
    readonly message: string
    /** What the sentence names. */
    readonly values: WorldProblemValues
}

const SENTENCES: Readonly<Record<WorldProblemCode, string>> = {
    required: "This is missing.",
    type: "This must be {expected}.",
    short: "This text must have at least {min} characters.",
    long: "This text must have at most {max} characters.",
    small: "This number must be at least {min}.",
    large: "This number must be at most {max}.",
    few: "This list must have at least {min} entries.",
    many: "This list must have at most {max} entries.",
    choice: "This must be one of: {allowed}.",
    form: "This text does not have the right form.",
    unknown: "There is no field {name} here.",
    version: "This file has a version this api-sim does not read; it reads {allowed}.",
    double: "{value} stands here a second time.",
    "no-person": "There is no person {value} in this file.",
    "no-picture": "There is no picture {value} in this file.",
    "no-account": "This shop has no bank account {value}.",
    "not-a-picture": "This is no PNG, JPEG or WebP picture as a data: URL.",
    "too-heavy": "This picture is larger than 1 MB.",
    "too-small": "This picture has a side under 16 pixels.",
    "too-large": "This picture has a side over 4096 pixels.",
    time: "This is no time: write a moment with its zone, such as 2026-01-15T09:30:00+07:00, or a time before now, such as -2d3h.",
    future: "This time lies in the future.",
    place: "{value} is not simulated here.",
    empty: "A text or a picture is needed.",
    phone: "This must be a Vietnamese number such as 84900000001.",
    balance: "The account does not hold that much money at this time.",
    key: "There is no setting {name} at this vendor.",
    "key-taken": "Another shop has the same key.",
    "shop-taken": "The shop {value} belongs to a person, and a file does not replace it.",
}

/** The place a path leads to, as a person reads it. */
export const placeOf = (path: ReadonlyArray<PropertyKey>): string =>
    path
        .map((step, index) => {
            if (typeof step === "number") return `[${step}]`
            return index === 0 ? String(step) : `.${String(step)}`
        })
        .join("")

/** A problem with its sentence. */
export const problem = (at: string, code: WorldProblemCode, values: WorldProblemValues = {}): WorldProblem => ({
    at,
    code,
    values,
    message: Object.entries(values).reduce(
        (text, [name, value]) => text.replace(`{${name}}`, () => String(value)),
        SENTENCES[code],
    ),
})

const EXPECTED: Readonly<Record<string, string>> = {
    string: "a text",
    number: "a number",
    int: "a whole number",
    boolean: "true or false",
    array: "a list",
    object: "an object",
    record: "an object",
}

const isMissing = (root: unknown, path: ReadonlyArray<PropertyKey>): boolean => {
    let value: unknown = root
    for (const step of path) {
        if (typeof value !== "object" || value === null) return true
        value = Object.entries(value).find(([key]) => key === String(step))?.[1]
    }
    return value === undefined
}

const sizeProblem = (at: string, issue: WorldIssue): WorldProblem | null => {
    if (issue.code !== "too_small" && issue.code !== "too_big") return null
    const isLow = issue.code === "too_small"
    const values: WorldProblemValues = isLow ? { min: Number(issue.minimum) } : { max: Number(issue.maximum) }
    if (issue.origin === "string") return problem(at, isLow ? "short" : "long", values)
    if (issue.origin === "array") return problem(at, isLow ? "few" : "many", values)
    return problem(at, isLow ? "small" : "large", values)
}

/** The problems one finding of the schema stands for, in the words of the file. */
export const schemaProblems = (root: unknown, issue: WorldIssue): Array<WorldProblem> => {
    const at = placeOf(issue.path)
    if (issue.code === "unrecognized_keys")
        return issue.keys.map((name) => problem(placeOf([...issue.path, name]), "unknown", { name }))
    if (isMissing(root, issue.path)) return [problem(at, "required")]
    if (at === "apiSimWorld") return [problem(at, "version", { allowed: 1 })]
    if (issue.code === "invalid_type")
        return [problem(at, "type", { expected: EXPECTED[issue.expected] ?? issue.expected })]
    if (issue.code === "invalid_value") return [problem(at, "choice", { allowed: issue.values.map(String).join(", ") })]
    return [sizeProblem(at, issue) ?? problem(at, issue.code === "custom" ? "many" : "form", { max: 100 })]
}
