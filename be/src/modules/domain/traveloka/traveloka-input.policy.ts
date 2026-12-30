import { lodgingRead, type LodgingReader } from "@modules/domain/lodging"
import { TravelokaError, TravelokaErrorCode } from "./errors/traveloka.error"

/** The refusal of an action, with the sentence a person reads. */
export const travelokaRefused = (
    message: string,
    code: TravelokaErrorCode = TravelokaErrorCode.InputInvalid,
): TravelokaError => new TravelokaError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const travelokaInput = <T>(input: unknown, schema: LodgingReader<T>, shape: string): T =>
    lodgingRead(input, schema, shape, (message) => {
        throw travelokaRefused(message)
    })
