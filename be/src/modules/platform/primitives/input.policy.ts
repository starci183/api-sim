import type { InputReading } from "./input.contracts"
import { ok, refused, unwrapOutcome } from "./outcome.mapper"

/** The body as its reader takes it; one it does not take is refused with the shape to send. */
export const inputOf = <T, C extends string>(input: unknown, reading: InputReading<T, C>): T => {
    const read = reading.reader.safeParse(input)
    const outcome = read.success ? ok(read.data) : refused(reading.code, { message: `Send ${reading.shape}.` })
    return unwrapOutcome(outcome, reading.raises)
}
