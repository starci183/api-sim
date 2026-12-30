import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.order.policy")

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

describe("SAPO_ORDER_ROUTES", () => {
    it("reads the movements of an order and reopens a closed one", async () => {
        const sim = await build()
        const none = await get(sim, "/admin/orders/1/transactions.json")
        const moves = await get(sim, "/admin/orders/450000002/transactions.json")
        const open = await sim.call("POST", "/admin/orders/450000002/open.json", { headers: headers(sim) })
        await sim.close()
        expect([none.status, moves.status, open.status]).toEqual([404, 200, 200])
    })
})
