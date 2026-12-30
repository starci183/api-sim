import { bookingApproveSchema } from "./booking.schema"
import { Test } from "@nestjs/testing"
import { bookingInput, bookingRefused } from "./booking-input.policy"

const SUBJECT: unique symbol = Symbol("booking-input.policy")

const subject = { bookingInput, bookingRefused }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

describe("the input of a Booking.com action", () => {
    it("passes a body of the right shape and refuses another with the shape to send", async () => {
        const input = await build()
        expect(input.bookingInput({ reviewId: "1" }, bookingApproveSchema, "{reviewId}")).toEqual({ reviewId: "1" })
        expect(() => input.bookingInput({ reviewId: 1 }, bookingApproveSchema, "{reviewId}")).toThrow(
            "BOOKING_INPUT_INVALID",
        )
    })
})
