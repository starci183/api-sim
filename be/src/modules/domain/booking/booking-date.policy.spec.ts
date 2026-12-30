import { Test } from "@nestjs/testing"
import { bookingDay, bookingDayAfter, bookingNights, bookingStamp } from "./booking-date.policy"

const SUBJECT: unique symbol = Symbol("booking-date.policy")

const subject = { bookingDay, bookingDayAfter, bookingNights, bookingStamp }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

describe("the dates of Booking.com", () => {
    it("counts the days and the nights of a stay, and writes the stamp of a message", async () => {
        const date = await build()
        const at = new Date("2026-01-31T23:00:00.000Z")

        expect([date.bookingDay(at), date.bookingDayAfter(at, 1)]).toEqual(["2026-01-31", "2026-02-01"])
        expect(date.bookingNights("2026-01-31", "2026-02-02")).toEqual(["2026-01-31", "2026-02-01"])
        expect(date.bookingNights("2026-02-02", "2026-01-31")).toEqual([])
        expect(date.bookingStamp(at.toISOString())).toBe("2026-01-31 23:00:00")
    })
})
