import { Test } from "@nestjs/testing"
import { bookingJson } from "./booking-body.policy"

const SUBJECT: unique symbol = Symbol("booking-body.policy")

const build = async (): Promise<typeof bookingJson> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => bookingJson }],
    }).compile()
    return moduleRef.get<typeof bookingJson>(SUBJECT)
}

describe("bookingJson", () => {
    it("reads JSON, and nothing of a body that is too large or no JSON", async () => {
        const read = await build()

        expect(read(Buffer.from('{"a":1}'), 100)).toEqual({ a: 1 })
        expect(read(Buffer.from('{"a":1}'), 3)).toBeUndefined()
        expect(read(Buffer.from("no"), 100)).toHaveProperty("cause")
    })
})
