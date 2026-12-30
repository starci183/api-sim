import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.hook.policy")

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

describe("SAPO_HOOK_ROUTES", () => {
    it("counts the webhooks and answers 404 for an unknown one", async () => {
        const sim = await build()
        const count = await get(sim, "/admin/webhooks/count.json")
        const none = await get(sim, "/admin/webhooks/1.json")
        const change = await sim.call("PUT", "/admin/webhooks/1.json", { headers: headers(sim), json: { webhook: {} } })
        const gone = await sim.call("DELETE", "/admin/webhooks/1.json", { headers: headers(sim) })
        await sim.close()
        expect([count.json, none.status, change.status, gone.status]).toEqual([{ count: 0 }, 404, 404, 404])
    })
})
