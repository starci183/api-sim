import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.secret.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("sapo secrets", () => {
    it("takes a wrong key for no caller", async () => {
        const sim = await build()
        const basic = Buffer.from(`sim_wrong:${sim.settings.values.apiSecret ?? ""}`).toString("base64")
        const answer = await sim.call("GET", "/admin/store.json", { headers: { authorization: `Basic ${basic}` } })
        await sim.close()
        expect(answer.status).toBe(401)
    })
})
