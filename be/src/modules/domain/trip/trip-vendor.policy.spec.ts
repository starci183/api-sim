import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TRIP_VENDOR } from "./trip-vendor.policy"

const SUBJECT: unique symbol = Symbol("trip.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRIP_VENDOR }, ...simulationProviders(TRIP_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRIP_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the Trip.com vendor", () => {
    it("answers an unknown path and a spoiled authorization in its own shape", async () => {
        const sim = await build()

        const unknown = await sim.call("POST", "/nothing", { json: {} })
        await sim.setMode("expired")
        const refused = await sim.call("POST", "/static/im/v2/setHotelImAccounts", {
            headers: { code: sim.settings.values.partnerCode ?? "" },
            json: {},
        })

        expect(unknown.status).toBe(404)
        expect(refused.json).toMatchObject({ code: "BM000018" })
        await sim.close()
    })
})
