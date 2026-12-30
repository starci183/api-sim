import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member, parsedBody, register } from "@tests/fixtures/builders/kiotviet.builder"
import { KIOTVIET_ACTIONS } from "./kiotviet-action.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.action.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the actions of the screen", () => {
    it("runs every example on the sample", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const results = []
        for (const action of KIOTVIET_ACTIONS) results.push(await sim.act(action.name, action.example))
        const listed = await sim.call("GET", "/customers", { headers, query: { includeRemoveIds: "true" } })

        expect(results).toHaveLength(9)
        expect(listed.json).toMatchObject({ removeId: [9100002] })
        await sim.close()
    })

    it("sends the webhooks of a sale and of a price change", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "invoice.update", "product.update", "order.update")

        await sim.act("sell", { branchId: "41001", productId: "5200001", quantity: "2" })
        await sim.act("change-price", { productId: "5200001", basePrice: "95000" })
        await sim.act("complete-order", { orderId: "6500001" })

        const bodies = sim.received.map((hook) => parsedBody(hook.body))
        expect(bodies.map((body) => member(body, "Notifications", 0, "Action"))).toEqual([
            "invoice.update.700123",
            "product.update.700123",
            "order.update.700123",
            "invoice.update.700123",
        ])
        expect(member(bodies[1], "Notifications", 0, "Data", 0)).toMatchObject({ BasePrice: 95_000, Code: "SP000001" })
        expect(member(bodies[2], "Notifications", 0, "Data", 0)).toMatchObject({ Status: 3 })
        await sim.close()
    })

    it("refuses what is not there and a closed order", async () => {
        const sim = await build()

        const tries = [
            ["sell", { branchId: "1", productId: "5200001", quantity: 1 }],
            ["sell", { branchId: "41001", productId: "1", quantity: 1 }],
            ["edit-customer", { customerId: "1" }],
            ["cancel-invoice", {}],
        ] as const
        for (const [name, input] of tries)
            await expect(sim.act(name, input)).rejects.toHaveProperty(
                "code",
                expect.stringMatching(
                    /^(KIOTVIET_BRANCH_MISSING|KIOTVIET_CUSTOMER_MISSING|KIOTVIET_INPUT_INVALID|KIOTVIET_PRODUCT_MISSING)$/,
                ),
            )
        await sim.act("complete-order", { orderId: "6500001" })
        await expect(sim.act("complete-order", { orderId: "6500001" })).rejects.toMatchObject({
            code: "KIOTVIET_ORDER_CLOSED",
        })
        await sim.close()
    })
})
