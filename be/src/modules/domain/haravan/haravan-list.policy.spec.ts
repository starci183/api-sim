import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.list.policy")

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

describe("haravan lists", () => {
    it("filters by time and ids and orders as asked", async () => {
        const sim = await build()
        const oldest = await get(sim, "/com/orders.json", { order: "created_at asc", fields: "name" })
        const none = await get(sim, "/com/orders.json", { created_at_max: "2000-01-01" })
        const one = await get(sim, "/com/orders.json", { ids: "1900000001", fields: "id" })
        await sim.close()
        expect(oldest.json).toEqual({ orders: [{ name: "#100001" }, { name: "#100002" }] })
        expect([none.json, one.json]).toEqual([{ orders: [] }, { orders: [{ id: 1_900_000_001 }] }])
    })
})
