import { GoogleError, GoogleErrorCode } from "./errors/google.error"
import type { GoogleReader } from "./google.schema"

/** The refusal of an action, with the sentence a person reads. */
export const googleRefused = (message: string): GoogleError =>
    new GoogleError({ code: GoogleErrorCode.InputInvalid, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const googleInput = <T>(input: unknown, schema: GoogleReader<T>, shape: string): T => {
    const { data, error } = schema.safeParse(input)
    if (error !== undefined || data === undefined) throw googleRefused(`Send ${shape}.`)
    return data
}
