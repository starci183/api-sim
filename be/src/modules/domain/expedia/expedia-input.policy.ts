import { inputOf } from "@modules/platform/primitives"
import type { ExpediaReader } from "./expedia.schema"
import { ExpediaError, ExpediaErrorCode } from "./errors/expedia.error"

/** The refusal of an action or an operation, with the sentence a person reads. */
export const expediaRefused = (message: string, code: ExpediaErrorCode = ExpediaErrorCode.InputInvalid): ExpediaError =>
    new ExpediaError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const expediaInput = <T>(input: unknown, schema: ExpediaReader<T>, shape: string): T =>
    inputOf(input, { reader: schema, shape, code: ExpediaErrorCode.InputInvalid, raises: ExpediaError })
