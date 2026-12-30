import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.seed.policy")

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

describe("sapoSeed", () => {
    it("starts the sample shop with two orders, one of them open", async () => {
        const sim = await build()
        const open = await get(sim, "/admin/orders/count.json")
        const all = await get(sim, "/admin/orders/count.json", { status: "any" })
        await sim.close()
        expect([open.json, all.json]).toEqual([{ count: 1 }, { count: 2 }])
    })
})
