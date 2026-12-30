import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.seed.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("a second shop at Traveloka", () => {
    it("is its own hotel with its own user name", async () => {
        const sim = await build()

        const other = await sim.openShop({ name: "Second" })

        expect(sim.state).toMatchObject({ hotel: { hotelCode: "SIM-H1" }, bookings: [] })
        expect(other.settings.values.username).not.toBe(sim.settings.values.username)
        await sim.close()
    })
})
