import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.route.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("sapoRoute", () => {
    it("lets a token header stand for no private app and refuses it", async () => {
        const sim = await build()
        const wrong = await sim.call("GET", "/admin/store.json", { headers: { "x-sapo-access-token": "sim_spt_none" } })
        const bare = await sim.call("GET", "/admin/store.json")
        await sim.close()
        expect([wrong.status, bare.status]).toEqual([401, 401])
    })
})
