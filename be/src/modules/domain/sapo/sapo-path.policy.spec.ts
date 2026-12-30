import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.path.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

const headers = (sim: SimulationHarness) => ({
    authorization: `Basic ${Buffer.from(`${sim.settings.values.apiKey ?? ""}:${sim.settings.values.apiSecret ?? ""}`).toString("base64")}`,
})

const get = (sim: SimulationHarness, path: string, query: Record<string, string> = {}) =>
    sim.call("GET", path, { headers: headers(sim), query })

afterEach(stopSimulations)

describe("storeInPath", () => {
    it("keeps each shop below its own address", async () => {
        const sim = await build()
        const own = await get(sim, "/tiem-mau/admin/store.json")
        const other = await get(sim, "/another/admin/store.json")
        await sim.close()
        expect([own.status, other.status]).toEqual([200, 404])
    })
})
