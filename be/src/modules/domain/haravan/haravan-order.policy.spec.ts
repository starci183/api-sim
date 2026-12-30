import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.order.policy")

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

describe("HARAVAN_ORDER_ROUTES", () => {
    it("counts with the filters of the list and refuses an unknown order", async () => {
        const sim = await build()
        const count = await get(sim, "/com/orders/count.json", { financial_status: "paid" })
        const closed = await sim.call("POST", "/com/orders/1/close.json", { headers: headers(sim) })
        await sim.close()
        expect([count.json, closed.status]).toEqual([{ count: 1 }, 404])
    })
})
