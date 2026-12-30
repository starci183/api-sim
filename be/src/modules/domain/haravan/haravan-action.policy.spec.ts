import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.action.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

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

    it("hands a counter sale over at once: paid, fulfilled, verified, and said so", async () => {
        const sim = await build()
        const sale = JSON.stringify(await sim.act("pos-sale", {}))
        await sim.close()
        expect(sale).toContain('"financial_status":"paid"')
        expect(sale).toContain('"fulfillment_status":"fulfilled"')
        expect(sale).toContain('"confirmed_status":"confirmed"')
        expect(sim.received.map((each) => each.headers["x-haravan-topic"])).toEqual([
            "orders/create",
            "orders/paid",
            "orders/fulfilled",
        ])
    })

    it("gives each refusal of the screen its own code", async () => {
        const sim = await build()
        const short = await sim.act("pos-sale", { quantity: 100 }).catch((error: unknown) => error)
        await sim.close()
        expect(short).toMatchObject({ code: "HARAVAN_STOCK_SHORT" })
    })

    it("removes the app, after telling it", async () => {
        const sim = await build()
        await sim.act("uninstall", {})
        await sim.close()
        expect(sim.received.map((each) => each.headers["x-haravan-topic"])).toEqual(["app/uninstalled"])
    })
})
