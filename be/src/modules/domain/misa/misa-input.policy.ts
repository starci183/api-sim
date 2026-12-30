import { inputOf } from "@modules/platform/primitives"
import { MisaError, MisaErrorCode } from "./errors/misa.error"
import type { MisaReader } from "./misa.schema"

/** The refusal of an action, with the sentence a person reads. */
export const misaRefused = (message: string, code: MisaErrorCode = MisaErrorCode.InputInvalid): MisaError =>
    new MisaError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const misaInput = <T>(input: unknown, schema: MisaReader<T>, shape: string): T =>
    inputOf(input, { reader: schema, shape, code: MisaErrorCode.InputInvalid, raises: MisaError })
