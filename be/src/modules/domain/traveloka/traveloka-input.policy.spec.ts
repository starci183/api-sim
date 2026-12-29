import { Test } from "@nestjs/testing"
import { travelokaInput } from "./traveloka-input.policy"
import { travelokaBookingSchema } from "./traveloka.schema"

const SUBJECT: unique symbol = Symbol("traveloka.input.policy")

/** The functions under test. */
interface Policy {
    readonly travelokaInput: typeof travelokaInput
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ travelokaInput }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("the body of a Traveloka action", () => {
    it("is read, or refused with the shape to send", async () => {
        const subject = await build()

        expect(subject.travelokaInput({ bookingId: "1" }, travelokaBookingSchema, "x")).toEqual({ bookingId: "1" })
        expect(() => subject.travelokaInput({}, travelokaBookingSchema, "x")).toThrow()
    })
})
