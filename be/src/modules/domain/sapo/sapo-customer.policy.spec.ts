import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.customer.policy")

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

describe("SAPO_CUSTOMER_ROUTES", () => {
    it("lists, counts, reads and refuses an unknown customer", async () => {
        const sim = await build()
        const count = await get(sim, "/admin/customers/count.json")
        const list = await get(sim, "/admin/customers.json", { limit: "1" })
        const none = await get(sim, "/admin/customers/1.json")
        const change = await sim.call("PUT", "/admin/customers/1.json", {
            headers: headers(sim),
            json: { customer: { note: "x" } },
        })
        await sim.close()
        expect([count.json, list.status, none.status, change.status]).toEqual([{ count: 2 }, 200, 404, 404])
    })
})
