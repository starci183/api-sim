import { Test } from "@nestjs/testing"
import { connectedHeaders, member } from "@tests/fixtures/builders/kiotviet.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.sale.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

const stockOf = async (sim: Awaited<ReturnType<typeof build>>, headers: Record<string, string>) => {
    const product = await sim.call("GET", "/products/5200002", { headers })
    return [member(product.json, "inventories", 0, "onHand"), member(product.json, "inventories", 0, "reserved")]
}

afterEach(stopSimulations)

describe("selling and ordering", () => {
    it("sets goods aside for an order and takes them when it is completed", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        await sim.act("take-order", { branchId: "41001", productId: "5200002", quantity: 2 })
        const ordered = await stockOf(sim, headers)
        await sim.act("complete-order", { orderId: "6500011" })

        expect(ordered).toEqual([12, 3])
        expect(await stockOf(sim, headers)).toEqual([10, 1])
        await sim.close()
    })

    it("brings the goods back when a sale is cancelled, once", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        await sim.act("sell", { branchId: "41001", productId: "5200002", quantity: 1 })
        const sold = await stockOf(sim, headers)
        await sim.act("cancel-invoice", { invoiceId: "6300011" })
        await sim.act("cancel-invoice", { invoiceId: "6300011" })

        expect(sold).toEqual([11, 1])
        expect(await stockOf(sim, headers)).toEqual([12, 1])
        await sim.close()
    })
})
