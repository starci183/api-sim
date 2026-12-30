import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.action.policy")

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

describe("SAPO_ACTIONS", () => {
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
        const noVariant = await sim.act("pos-sale", { variantId: 5 }).then(
            () => "done",
            () => "refused",
        )
        await sim.close()
        expect([noOne, bad, noOrder, noVariant]).toEqual(["refused", "refused", "refused", "refused"])
    })

    it("hands a counter sale over at once, and gives a refusal its own code", async () => {
        const sim = await build()
        const sale = JSON.stringify(await sim.act("pos-sale", {}))
        const short = await sim.act("pos-sale", { quantity: 100 }).catch((error: unknown) => error)
        await sim.close()
        expect(sale).toContain('"financial_status":"paid"')
        expect(sale).toContain('"fulfillment_status":"fulfilled"')
        expect(short).toMatchObject({ code: "SAPO_STOCK_SHORT" })
    })

    it("approves an order once, and refuses a cancelled one", async () => {
        const sim = await build()
        const approved = () =>
            sim.act("approve", { orderId: 450_000_001 }).then(
                (result) => JSON.stringify(result),
                () => "refused",
            )
        const first = await approved()
        const second = await approved()
        await sim.act("cancel", { orderId: 450_000_001 })
        const cancelled = await approved()
        await sim.close()
        expect(first).toContain('"confirmed":true')
        expect(second).toContain('"deliveryIds":[]')
        expect(cancelled).toBe("refused")
    })

    it("changes a price, cancels an order and removes the app", async () => {
        const sim = await build()
        await sim.act("cancel", { orderId: 450_000_001 })
        await sim.act("product", { variantId: 808_000_001, price: 160_000 })
        await sim.act("uninstall", {})
        const variant = await get(sim, "/admin/variants/808000001.json")
        await sim.close()
        expect(variant.status).toBe(200)
    })
})
