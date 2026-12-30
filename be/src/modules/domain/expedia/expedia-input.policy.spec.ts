import { Test } from "@nestjs/testing"
import { expediaReservationSchema } from "./expedia.schema"
import { expediaInput, expediaRefused } from "./expedia-input.policy"

const SUBJECT: unique symbol = Symbol("expedia.input.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => expediaInput }],
    }).compile()
    return moduleRef.get<typeof expediaInput>(SUBJECT)
}

describe("the input of an action", () => {
    it("is read by its schema", async () => {
        const read = await subject()

        expect(read({ reservationId: "1" }, expediaReservationSchema, "{}")).toEqual({ reservationId: "1" })
    })

    it("is refused with the shape when wrong, and a refusal carries its sentence", async () => {
        const read = await subject()

        expect(() => read({}, expediaReservationSchema, "{}")).toThrow("EXPEDIA_INPUT_INVALID")
        expect(expediaRefused("gone").params).toEqual({ message: "gone" })
    })
})
