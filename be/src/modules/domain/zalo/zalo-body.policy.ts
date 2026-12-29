import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import type { ZaloReader } from "./zalo.schema"

/** A text read as JSON: the value, or what stopped the read. */
const attempt = (text: string) => {
    try {
        const value: unknown = JSON.parse(text)
        return { value, error: null }
    } catch (error) {
        return { value: null, error }
    }
}

/** A JSON text as the schema reads it, or null when it is no JSON or has the wrong shape. */
export const parsedText = <T>(text: string, schema: ZaloReader<T>): T | null => {
    const { value, error } = attempt(text)
    return error === null ? (schema.safeParse(value).data ?? null) : null
}

/** The JSON body of a call, or null. */
export const jsonOf = <T>(request: SimulationRequest, schema: ZaloReader<T>): T | null =>
    parsedText(request.rawBody.toString("utf8"), schema)
