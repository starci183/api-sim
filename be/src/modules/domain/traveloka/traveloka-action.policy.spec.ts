import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.action.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("a traveller at Traveloka", () => {
    it("is sent again the same booking, and needs a profile that exists", async () => {
        const sim = await build()
        await sim.act("book", { profileId: "p-an" })

        await sim.act("repeat", { bookingId: "9900000001" })

        expect(sim.received).toHaveLength(2)
        await expect(sim.act("book", { profileId: "nobody" })).rejects.toThrow()
        await expect(sim.act("cancel", { bookingId: "1" })).rejects.toThrow()
        await sim.close()
    })
})
