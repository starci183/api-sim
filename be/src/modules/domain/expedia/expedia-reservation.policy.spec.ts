import { Test } from "@nestjs/testing"
import { askExpedia, memberOf, textOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { dayAfter, nightsOf } from "./expedia-reservation.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.reservation.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => nightsOf }],
    }).compile()
    return moduleRef.get<typeof nightsOf>(SUBJECT)
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the reservations of a property", () => {
    it("counts nights and days", async () => {
        const nights = await subject()

        expect(nights({ checkInDate: "2026-01-30", checkOutDate: "2026-02-02" })).toBe(3)
        expect(dayAfter("2026-01-31T00:00:00.000Z", 1)).toBe("2026-02-01")
    })

    it("puts a new booking first and refuses to act twice on a cancelled one", async () => {
        const sim = await build()

        const booked = await sim.act("book", { profileId: "p-an", arrival: "2026-03-01", nights: 2 })
        const reservationId = textOf(booked.result, "id")
        await sim.act("cancel", { reservationId })
        const listed = await askExpedia(sim, `{ reservation(id: "${reservationId}") { status checkOutDate } }`)

        expect(memberOf(sim.state, "reservations", 0, "id")).toBe(reservationId)
        expect(memberOf(listed.json, "data", "reservation")).toEqual({
            status: "CANCELLED",
            checkOutDate: "2026-03-03",
        })
        await expect(sim.act("cancel", { reservationId })).rejects.toMatchObject({ code: "EXPEDIA_NOT_ALLOWED" })
    })
})
