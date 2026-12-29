import { Test } from "@nestjs/testing"
import { bookingUuid } from "./booking-id.policy"

const SUBJECT: unique symbol = Symbol("booking-id.policy")

const subject = { bookingUuid }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

describe("the ids of Booking.com", () => {
    it("gives the same id for the same parts", async () => {
        const id = await build()

        expect(id.bookingUuid("a", "b")).toBe(id.bookingUuid("a", "b"))
        expect(id.bookingUuid("ab")).not.toBe(id.bookingUuid("a", "b"))
        expect(id.bookingUuid("a")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
    })
})
