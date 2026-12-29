/** One thing a person can do at a vendor, as `GET /_sim/actions` lists it: no words, those are the web app's own. */
export interface SimulationAction {
    /** `<vendor>.<action>`: with a field's name it keys the words of the screen. */
    readonly id: string
    readonly vendor: string
    /** The path of the control API that runs it, `/_sim` included. */
    readonly path: string
    /** The input as JSON Schema. */
    readonly input: Readonly<Record<string, unknown>>
    /** One input the action accepts; an id made at run time stands in it as a sentence. */
    readonly example: Readonly<Record<string, unknown>>
}

/** What an action sends: only values JSON has. */
export type SimulationActionBody = Readonly<Record<string, string | number | boolean | ReadonlyArray<string>>>

/** What an action did: the webhooks it made, and its own answer. */
export interface SimulationActionOutcome {
    readonly deliveryIds: ReadonlyArray<string>
    readonly result?: unknown
}

/** How one field of an action is filled in. */
export type ActionFieldKind =
    "text" | "prose" | "number" | "choice" | "switch" | "source" | "sources" | "moment" | "picture"

/** One field of an action, read from its schema. */
export interface SchemaField {
    readonly name: string
    readonly kind: ActionFieldKind
    readonly isRequired: boolean
    /** The values of a choice, in the schema's order. */
    readonly choices: ReadonlyArray<string>
    /** Where the choices of a source come from: a dot path into the vendor's state, or `profiles`. */
    readonly source: string
    /** The value the action takes when the field is left out, as the form holds it. */
    readonly fallback: string
    readonly minimum: number | undefined
    readonly maximum: number | undefined
    readonly maxLength: number | undefined
}

/** The value of one field while it is edited: a text, or the ticked ids of a list. */
export type ActionValue = string | ReadonlyArray<string>

/** The form of one action by field name. */
export type ActionValues = Readonly<Record<string, ActionValue>>

/** One thing a source field can name. */
export interface ActionOption {
    readonly value: string
    /** The thing's own name, or its id when it has none. */
    readonly name: string
    /** The person it belongs to, or an empty string. */
    readonly profileId: string
    /** When it was made, or an empty string. */
    readonly at: string
    /** The thing itself, for the fields that are filled from it. */
    readonly item: Readonly<Record<string, unknown>>
}

/** Why a field is not accepted, as a stable code the screen words. */
export type ActionProblem =
    | "required"
    | "nothingToChoose"
    | "notANumber"
    | "tooSmall"
    | "tooLarge"
    | "tooLong"
    | "tooBig"
    | "notATime"
    | "endBeforeStart"
    | "mixedTimes"
