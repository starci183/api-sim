import type { AgodaReader } from "./agoda.schema"
import { AgodaError, AgodaErrorCode } from "./errors/agoda.error"

/** The refusal of an action, with the sentence a person reads. */
export const agodaRefused = (message: string): AgodaError =>
    new AgodaError({ code: AgodaErrorCode.InputInvalid, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const agodaInput = <T>(input: unknown, schema: AgodaReader<T>, shape: string): T => {
    const result = schema.safeParse(input)
    if (!result.success) throw agodaRefused(`Send ${shape}.`)
    return result.data
}
