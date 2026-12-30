import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.customer.policy")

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

describe("HARAVAN_CUSTOMER_ROUTES", () => {
    it("lists, counts, searches and reads a customer", async () => {
        const sim = await build()
        const all = await get(sim, "/com/customers.json", { fields: "id" })
        const count = await get(sim, "/com/customers/count.json")
        const found = await get(sim, "/com/customers/search.json", { query: "nobody", created_at_min: "2020-01-01" })
        const none = await get(sim, "/com/customers/1.json")
        await sim.close()
        expect([all.status, count.json, found.json, none.status]).toEqual([200, { count: 2 }, { customers: [] }, 404])
    })
})
