import { inputOf } from "@modules/platform/primitives"
import type { AgodaReader } from "./agoda.schema"
import { AgodaError, AgodaErrorCode } from "./errors/agoda.error"

/** The refusal of an action, with the sentence a person reads. */
export const agodaRefused = (message: string, code: AgodaErrorCode = AgodaErrorCode.InputInvalid): AgodaError =>
    new AgodaError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const agodaInput = <T>(input: unknown, schema: AgodaReader<T>, shape: string): T =>
    inputOf(input, { reader: schema, shape, code: AgodaErrorCode.InputInvalid, raises: AgodaError })
