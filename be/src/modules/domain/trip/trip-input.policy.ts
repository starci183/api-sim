import { TripError, TripErrorCode } from "./errors/trip.error"
import type { TripReader } from "./trip.schema"

/** The refusal of an action, with the sentence a person reads. */
export const tripRefused = (message: string): TripError =>
    new TripError({ code: TripErrorCode.InputInvalid, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const tripInput = <T>(input: unknown, schema: TripReader<T>, shape: string): T => {
    const { success, data, error } = schema.safeParse(input)
    if (!success) throw tripRefused(`Send ${shape}. Check "${error.issues[0]?.path.join(".") ?? ""}".`)
    return data
}
