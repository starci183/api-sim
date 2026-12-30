import { BookingError, BookingErrorCode } from "./errors/booking.error"
import type { BookingReader } from "./booking.schema"

/** The refusal of an action, with the sentence a person reads. */
export const bookingRefused = (message: string, code: BookingErrorCode = BookingErrorCode.InputInvalid): BookingError =>
    new BookingError({ code, params: { message } })

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send and what is wrong. */
export const bookingInput = <T>(input: unknown, schema: BookingReader<T>, shape: string): T => {
    const result = schema.safeParse(input)
    if (!result.success) throw bookingRefused(`Send ${shape}. ${result.error.issues[0]?.message ?? ""}`.trim())
    return result.data
}
