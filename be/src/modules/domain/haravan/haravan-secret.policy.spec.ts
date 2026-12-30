import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.secret.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("haravan secrets", () => {
    it("takes the token only as a bearer", async () => {
        const sim = await build()
        const bare = await sim.call("GET", "/com/shop.json", {
            headers: { authorization: sim.settings.values.accessToken ?? "" },
        })
        await sim.close()
        expect(bare.status).toBe(401)
    })
})
