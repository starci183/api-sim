import { Test } from "@nestjs/testing"
import { tripInput } from "./trip-input.policy"
import { tripCloseSchema } from "./trip.schema"

const SUBJECT: unique symbol = Symbol("trip.input.policy")

/** The function under test. */
interface Policy {
    readonly tripInput: typeof tripInput
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ tripInput }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("the body of a Trip.com action", () => {
    it("is read, or refused with the shape to send", async () => {
        const subject = await build()

        expect(subject.tripInput({ chatGroupId: "a" }, tripCloseSchema, "x")).toEqual({ chatGroupId: "a" })
        expect(() => subject.tripInput({}, tripCloseSchema, "x")).toThrow()
    })
})
