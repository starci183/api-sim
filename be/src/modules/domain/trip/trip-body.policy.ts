import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import { tripError } from "./trip-answer.policy"
import type { TripReader } from "./trip.schema"

/** A body read: the value, or the refusal to answer with. */
export type TripRead<T> = { readonly body: T } | { readonly refusal: SimulationResponse }

const jsonValue = (text: string) => {
    try {
        const value: unknown = JSON.parse(text)
        return { value, isJson: true }
    } catch (error) {
        return { value: error, isJson: false }
    }
}

/** The JSON body of a call as the schema reads it; what is no JSON or lacks a field gets the code Trip has for it. */
export const tripBody = <T>(request: SimulationRequest, schema: TripReader<T>): TripRead<T> => {
    const { value, isJson } = jsonValue(request.rawBody.toString("utf8"))
    if (!isJson) return { refusal: tripError("CB1005", "The request is not JSON") }
    const result = schema.safeParse(value)
    if (result.success) return { body: result.data }
    const [issue] = result.error.issues
    const field = issue?.path.join(".") ?? ""
    return { refusal: tripError("CB1007", `Required field missing or malformed: ${field}`) }
}
