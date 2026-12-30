import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { kiotvietWords } from "./kiotviet-words.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.order.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

const ORDER = {
    branchId: 41001,
    orderDetails: [{ productCode: "SP000001", quantity: 2 }],
    customer: { name: "New Person", contactNumber: "0900000303" },
}

const stockOf = async (sim: Awaited<ReturnType<typeof build>>, headers: Record<string, string>) => {
    const answer = await sim.call("GET", "/products/5200001", { headers })
    return [member(answer.json, "inventories", 0, "onHand"), member(answer.json, "inventories", 0, "reserved")]
}

afterEach(stopSimulations)

describe("/orders", () => {
    it("sets the goods aside and makes the new customer", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const made = await sim.call("POST", "/orders", { headers, json: ORDER })

        expect(made.json).toMatchObject({
            code: "DH000011",
            status: 1,
            statusValue: kiotvietWords("status.orderDraft"),
            total: 180_000,
        })
        expect(member(made.json, "customerName")).toBe("New Person")
        expect(await stockOf(sim, headers)).toEqual([34, 2])
        await sim.close()
    })

    it("makes the invoice at once with makeInvoice", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const made = await sim.call("POST", "/orders", { headers, json: { ...ORDER, makeInvoice: true } })
        const invoices = await sim.call("GET", "/invoices", {
            headers,
            query: { orderId: String(member(made.json, "id")) },
        })

        expect(made.json).toMatchObject({ status: 3, totalPayment: 180_000 })
        expect(invoices.json).toMatchObject({ total: 1, data: [{ total: 180_000 }] })
        expect(await stockOf(sim, headers)).toEqual([32, 0])
        await sim.close()
    })

    it("changes and cancels an open order, and leaves a closed one", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await sim.call("POST", "/orders", { headers, json: ORDER })
        const lines = [{ productId: 5200001, quantity: 5 }]

        const changed = await sim.call("PUT", "/orders/6500011", { headers, json: { orderDetails: lines } })
        const reserved = await stockOf(sim, headers)
        const gone = await sim.call("DELETE", "/orders/6500011", { headers, query: { IsVoidPayment: "true" } })
        const again = await sim.call("DELETE", "/orders/6500011", { headers })

        expect([changed.status, reserved, gone.status, again.status]).toEqual([200, [34, 5], 200, 400])
        expect(await stockOf(sim, headers)).toEqual([34, 0])
        await sim.close()
    })
})
