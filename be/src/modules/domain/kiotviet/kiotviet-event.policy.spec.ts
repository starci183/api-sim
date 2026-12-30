import { Test } from "@nestjs/testing"
import { connectedHeaders, member, parsedBody, register } from "@tests/fixtures/builders/kiotviet.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.event.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the webhooks of the store", () => {
    it("sends an envelope with the event and the store's number, one for each registration", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "product.update")

        await sim.act("change-price", { productId: "5200001", basePrice: 95_000 })

        const body = parsedBody(sim.received[0]?.body)
        expect(sim.received).toHaveLength(1)
        expect(member(body, "Attempt")).toBe(1)
        expect(member(body, "Notifications", 0, "Action")).toBe("product.update.700123")
        expect(member(body, "Notifications", 0, "Data", 0)).toMatchObject({ Id: 5200001, BasePrice: 95_000 })
        await sim.close()
    })

    it("sends nothing for an event nobody registered", async () => {
        const sim = await build()

        await sim.act("receive-stock", { branchId: "41001", productId: "5200001", quantity: 1 })

        expect(sim.received).toEqual([])
        await sim.close()
    })
})
