import { Test } from "@nestjs/testing"
import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.seed.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the data a shop starts with at Agoda", () => {
    it("holds one booking with the question of its guest in the sample shop", async () => {
        const sim = await build()

        expect(sim.state).toMatchObject({
            bookings: [{ id: "800900100", status: "ConfirmBooking", profileId: "p-an" }],
            conversations: [{ id: "700100200", unread: { property: 1, guest: 0 }, messages: [{ sender: "guest" }] }],
        })
        expect(sim.state).toMatchObject({ propertyId: "5550001", bookings: [{ guestName: SEED_NAMES["p-an"] }] })
        await sim.close()
    })

    it("holds nothing but its own property id in a shop made on the screen", async () => {
        const sim = await build()

        const other = await sim.openShop({ name: "Second" })

        expect(other.state).toMatchObject({ propertyName: "Second", bookings: [], conversations: [], tokens: [] })
        expect(other.state).toHaveProperty("propertyId", expect.stringMatching(/^1\d{6}$/))
        await sim.close()
    })
})
