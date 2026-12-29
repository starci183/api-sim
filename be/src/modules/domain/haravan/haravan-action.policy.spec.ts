import { Test } from "@nestjs/testing"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.action.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

describe("HARAVAN_ACTIONS", () => {
    it("refuses an input that does not read and a thing that is not there", async () => {
        const sim = await build()
        const noOne = await sim.act("web-order", { profileId: "p-none" }).then(
            () => "done",
            () => "refused",
        )
        const bad = await sim.act("payment", {}).then(
            () => "done",
            () => "refused",
        )
        const noOrder = await sim.act("ship", { orderId: 5 }).then(
            () => "done",
            () => "refused",
        )
        await sim.close()
        expect([noOne, bad, noOrder]).toEqual(["refused", "refused", "refused"])
    })

    it("removes the app, after telling it", async () => {
        const sim = await build()
        await sim.act("uninstall", {})
        await sim.close()
        expect(sim.received.map((each) => each.headers["x-haravan-topic"])).toEqual(["app/uninstalled"])
    })
})
