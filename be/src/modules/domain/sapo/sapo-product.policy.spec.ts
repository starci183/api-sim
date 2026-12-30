import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.product.policy")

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

describe("SAPO_PRODUCT_ROUTES", () => {
    it("lists, counts and reads products and their variants", async () => {
        const sim = await build()
        const list = await get(sim, "/admin/products.json", { fields: "id", collection_id: "1" })
        const count = await get(sim, "/admin/products/count.json")
        const none = await get(sim, "/admin/products/1.json")
        const variants = await get(sim, "/admin/products/1/variants.json")
        const variant = await get(sim, "/admin/variants/1.json")
        await sim.close()
        expect([list.json, count.json, none.status, variants.status, variant.status]).toEqual([
            { products: [] },
            { count: 2 },
            404,
            404,
            404,
        ])
    })
})
