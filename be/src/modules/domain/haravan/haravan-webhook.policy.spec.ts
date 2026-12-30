import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.webhook.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("HARAVAN_WEBHOOK", () => {
    it("sends again after an answer other than 200", async () => {
        const sim = await build()
        sim.reply(201)
        await sim.act("confirm", { orderId: 1_900_000_001 })
        await sim.forward(60_000)
        await sim.close()
        expect(sim.received).toHaveLength(2)
    })
})
