import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.list.policy")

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

describe("sapo lists", () => {
    it("filters by time and id and counts the pages from one", async () => {
        const sim = await build()
        const second = await get(sim, "/admin/orders.json", { status: "any", limit: "1", page: "2", fields: "name" })
        const later = await get(sim, "/admin/orders.json", { status: "any", since_id: "450000001", fields: "name" })
        const none = await get(sim, "/admin/orders.json", { created_on_max: "2000-01-01" })
        await sim.close()
        expect([second.json, later.json, none.json]).toEqual([
            { orders: [{ name: "#1101" }] },
            { orders: [{ name: "#1102" }] },
            { orders: [] },
        ])
    })
})
