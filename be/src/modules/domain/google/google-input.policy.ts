import { GoogleError, GoogleErrorCode } from "./errors/google.error"
import type { GoogleReader } from "./google.schema"

/** The refusal of an action, with the sentence a person reads. */
export const googleRefused = (message: string, code: GoogleErrorCode = GoogleErrorCode.InputInvalid): GoogleError =>
    new GoogleError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const googleInput = <T>(input: unknown, schema: GoogleReader<T>, shape: string): T => {
    const { data, error } = schema.safeParse(input)
    if (error !== undefined || data === undefined) throw googleRefused(`Send ${shape}.`)
    return data
}

/** What is found by its id. */
interface Identified {
    readonly id: string
}

/** The one of a list with this id; without it the action is refused with the sentence. */
export const googleHeld = <T extends Identified>(
    list: ReadonlyArray<T>,
    id: string,
    missing: string,
    code?: GoogleErrorCode,
): T => {
    const held = list.find((candidate) => candidate.id === id)
    if (!held) throw googleRefused(missing, code)
    return held
}
