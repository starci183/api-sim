import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.product.policy")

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

describe("HARAVAN_PRODUCT_ROUTES", () => {
    it("lists, counts and reads products and their variants", async () => {
        const sim = await build()
        const list = await get(sim, "/com/products.json", { sku: "GIO-N", fields: "id" })
        const count = await get(sim, "/com/products/count.json")
        const one = await get(sim, "/com/products/1000000001.json", { fields: "id" })
        const variant = await get(sim, "/com/variants/1200000001.json")
        const none = await get(sim, "/com/products/1/variants.json")
        await sim.close()
        expect([list.status, count.json, one.json, variant.status, none.status]).toEqual([
            200,
            { count: 2 },
            { product: { id: 1_000_000_001 } },
            200,
            404,
        ])
    })
})
