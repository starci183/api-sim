import { Test } from "@nestjs/testing"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { memberOf } from "@tests/fixtures/builders/booking.builder"

import { SEED_NAMES } from "@modules/platform/simulation-vendor"

const SUBJECT: unique symbol = Symbol("booking-action.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

const HALF_HOUR_MS = 30 * 60 * 1000

describe("what a guest does at Booking.com", () => {
    it("books, and the property gets the fallback e-mail when nothing is acknowledged in half an hour", async () => {
        const sim = await bookingSim()

        await sim.act("book", { profileId: "p-dung", daysAhead: 3, nights: 2 })
        const made = memberOf(sim.state, "reservations", -1)
        const name = SEED_NAMES["p-dung"].split(" ")
        await sim.forward(HALF_HOUR_MS)

        expect(made).toMatchObject({
            id: "4100200301",
            ackPending: "new",
            room: { arrival: "2026-01-18", departure: "2026-01-20" },
            guest: { countryCode: "VN" },
        })
        expect(memberOf(made, "guest", "surname")).toBe(name[0])
        expect(memberOf(sim.state, "reservations", -1, "isFallbackSent")).toBe(true)
        expect(memberOf(sim.state, "conversations", -1, "messages")).toEqual([])
        await sim.close()
    })

    it("refuses what is not there with a sentence", async () => {
        const sim = await bookingSim()

        const refused = await Promise.allSettled([
            sim.act("book", { profileId: "p-nobody" }),
            sim.act("cancel", { reservationId: "1" }),
            sim.act("messages", { reservationId: "4100200300" }),
            sim.act("flag-phishing", { messageId: "nothing" }),
            sim.act("reviews", { reservationId: "4100200298", score: 5 }),
            sim.act("approve-reply", { reviewId: "nothing" }),
        ])

        expect(refused.map(({ status }) => status)).toEqual(Array.from({ length: 6 }, () => "rejected"))
        await sim.close()
    })

    it("keeps a changed reservation among the new ones until the app took it", async () => {
        const sim = await bookingSim()

        await sim.act("change", { reservationId: "4100200300", nights: 4 })

        expect(memberOf(sim.state, "reservations", 2)).toMatchObject({ status: "modified", ackPending: "new" })
        await sim.close()
    })

    it("reviews with scores only when no words are given", async () => {
        const sim = await bookingSim()

        await sim.act("reviews", { reservationId: "4100200300", score: 7 })

        expect(memberOf(sim.state, "reviews", -1, "content")).toBeNull()
        await sim.close()
    })
})
