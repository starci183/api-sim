import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.route.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

const headers = (sim: SimulationHarness) => ({ authorization: `Bearer ${sim.settings.values.accessToken ?? ""}` })

const get = (sim: SimulationHarness, path: string, query: Record<string, string> = {}) =>
    sim.call("GET", path, { headers: headers(sim), query })

afterEach(stopSimulations)

describe("haravanRoute", () => {
    it("answers 401 for no token and 404 for no path", async () => {
        const sim = await build()
        const none = await sim.call("GET", "/com/shop.json")
        const unknown = await get(sim, "/com/nothing.json")
        await sim.close()
        expect([none.status, unknown.status]).toEqual([401, 404])
    })
    it("takes the token only as a bearer", async () => {
        const sim = await build()
        const bare = await sim.call("GET", "/com/shop.json", {
            headers: { authorization: sim.settings.values.accessToken ?? "" },
        })
        await sim.close()
        expect(bare.status).toBe(401)
    })
})
