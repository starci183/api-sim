import { Test } from "@nestjs/testing"
import { agodaInput, agodaRefused } from "./agoda-input.policy"
import { agodaBookingSchema } from "./agoda.schema"

const SUBJECT: unique symbol = Symbol("agoda.input.policy")

type Subject = {
    readonly agodaInput: typeof agodaInput
    readonly agodaRefused: typeof agodaRefused
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { agodaInput, agodaRefused } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("agodaInput", () => {
    it("answers the body as the schema reads it, and refuses another with the shape to send", async () => {
        const subject = await build()

        const read = subject.agodaInput({ bookingId: "a" }, agodaBookingSchema, '{"bookingId": text}')

        expect(read).toEqual({ bookingId: "a" })
        expect(() => subject.agodaInput({ other: 1 }, agodaBookingSchema, '{"bookingId": text}')).toThrow(
            subject.agodaRefused('Send {"bookingId": text}.'),
        )
    })
})
