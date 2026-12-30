import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.record.policy")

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

describe("haravan records", () => {
    it("keeps the customer totals in step with their orders", async () => {
        const sim = await build()
        const before = await get(sim, "/com/customers/search.json", { query: "an@", fields: "orders_count" })
        await sim.act("web-order", { profileId: "p-an" })
        const after = await get(sim, "/com/customers/search.json", { query: "an@", fields: "orders_count" })
        await sim.close()
        expect([before.json, after.json]).toEqual([
            { customers: [{ orders_count: 1 }] },
            { customers: [{ orders_count: 2 }] },
        ])
    })
})
