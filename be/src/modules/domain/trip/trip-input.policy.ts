import { lodgingRead, type LodgingReader } from "@modules/domain/lodging"
import { TripError, TripErrorCode } from "./errors/trip.error"

/** The refusal of an action, with the sentence a person reads. */
export const tripRefused = (message: string, code: TripErrorCode = TripErrorCode.InputInvalid): TripError =>
    new TripError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const tripInput = <T>(input: unknown, schema: LodgingReader<T>, shape: string): T =>
    lodgingRead(input, schema, shape, (message) => {
        throw tripRefused(message)
    })
