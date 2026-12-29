import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import type { GoogleReader } from "./google.schema"

/** A body read as JSON, or why it is none. */
interface ReadJson {
    /** The parsed body; an empty body reads as `{}`. */
    readonly value?: unknown
    /** Why it could not be parsed. */
    readonly cause?: unknown
}

const readJson = (text: string): ReadJson => {
    try {
        const value: unknown = JSON.parse(text || "{}")
        return { value }
    } catch (cause) {
        return { cause }
    }
}

/** A JSON text as the schema reads it, or null when it is wrong. */
export const jsonText = <T>(text: string, schema: GoogleReader<T>): T | null => {
    const parsed = schema.safeParse(readJson(text).value)
    return parsed.success ? parsed.data : null
}

/** The JSON body of a call as the schema reads it, or null when it is wrong. */
export const jsonBody = <T>(request: SimulationRequest, schema: GoogleReader<T>): T | null =>
    jsonText(request.rawBody.toString("utf8"), schema)
