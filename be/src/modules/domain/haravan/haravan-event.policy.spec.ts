import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.event.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("emitNotices", () => {
    it("sends each topic with the organisation number", async () => {
        const sim = await build()
        await sim.act("payment", { orderId: 1_900_000_001 })
        await sim.close()
        expect(sim.received.map((each) => [each.headers["x-haravan-topic"], each.headers["x-haravan-org-id"]])).toEqual(
            [
                ["orders/paid", "200000001"],
                ["orders/updated", "200000001"],
            ],
        )
    })
})
