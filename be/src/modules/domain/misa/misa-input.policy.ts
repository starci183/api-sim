import { MisaError, MisaErrorCode } from "./errors/misa.error"
import type { MisaReader } from "./misa.schema"

/** The refusal of an action, with the sentence a person reads. */
export const misaRefused = (message: string): MisaError =>
    new MisaError({ code: MisaErrorCode.InputInvalid, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const misaInput = <T>(input: unknown, schema: MisaReader<T>, shape: string): T => {
    const result = schema.safeParse(input)
    if (!result.success) throw misaRefused(`Send ${shape}.`)
    return result.data
}
