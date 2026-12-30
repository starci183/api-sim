import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.seed.policy")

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

describe("haravanSeed", () => {
    it("starts the sample shop with two orders and its products", async () => {
        const sim = await build()
        const orders = await get(sim, "/com/orders/count.json")
        const products = await get(sim, "/com/products/count.json")
        await sim.close()
        expect([orders.json, products.json]).toEqual([{ count: 2 }, { count: 2 }])
    })
})
