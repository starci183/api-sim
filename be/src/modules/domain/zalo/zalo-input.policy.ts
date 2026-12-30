import { ZaloError, ZaloErrorCode } from "./errors/zalo.error"
import type { ZaloReader } from "./zalo.schema"

/** The refusal of an action, with the sentence a person reads. */
export const zaloRefused = (message: string, code: ZaloErrorCode = ZaloErrorCode.InputInvalid): ZaloError =>
    new ZaloError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const zaloInput = <T>(input: unknown, schema: ZaloReader<T>, shape: string): T => {
    const result = schema.safeParse(input)
    if (result.success) return result.data
    throw zaloRefused(`Send ${shape}.`)
}
