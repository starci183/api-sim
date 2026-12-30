import type { SimulationActionResult, SimulationDeliveryId } from "@modules/platform/simulation-vendor"

/** A schema as far as an action needs it. */
export interface LodgingReader<T> {
    /** Reads a body, or says what is wrong with it. */
    safeParse(input: unknown): LodgingReading<T>
}

/** What a schema says of a body. */
export type LodgingReading<T> =
    | { readonly success: true; readonly data: T; readonly error?: never }
    | { readonly success: false; readonly data?: never; readonly error: LodgingIssues }

/** The faults of a body. */
export interface LodgingIssues {
    /** One per field. */
    readonly issues: ReadonlyArray<LodgingIssue>
}

/** One fault. */
export interface LodgingIssue {
    /** Where it is. */
    readonly path: ReadonlyArray<PropertyKey>
}

/** Throws the refusal of the vendor with a sentence. */
export type LodgingRefuse = (message: string) => never

/** The body of an action as the schema reads it; a wrong one is refused by `refuse` with the shape to send. */
export const lodgingRead = <T>(input: unknown, schema: LodgingReader<T>, shape: string, refuse: LodgingRefuse): T => {
    const { success, data, error } = schema.safeParse(input)
    if (success) return data
    return refuse(`Send ${shape}. Check "${error.issues[0]?.path.map(String).join(".") ?? ""}".`)
}

/** What an action answers: the webhooks it queued and what it made. */
export const lodgingDone = (ids: ReadonlyArray<SimulationDeliveryId>, result: unknown): SimulationActionResult => ({
    deliveryIds: ids.filter((id): id is string => id !== null),
    result,
})
