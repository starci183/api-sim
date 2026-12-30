import { Test } from "@nestjs/testing"
import { connectedHeaders, member, parsedBody, register } from "@tests/fixtures/builders/kiotviet.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.customer.book.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the customers of a store", () => {
    it("gives a new one the next number and code and tells the app", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "customer.update")

        const made = await sim.call("POST", "/customers", { headers, json: { name: "New Person" } })

        expect(made.json).toMatchObject({ name: "New Person", code: "KH000011" })
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })

    it("keeps what a change leaves out and tells of a deletion by its id", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "customer.delete")

        await sim.act("edit-customer", { customerId: "9100001", comments: "Call first" })
        const changed = await sim.call("GET", "/customers/9100001", { headers })
        await sim.act("delete-customer", { customerId: "9100001" })

        expect(member(changed.json, "comments")).toBe("Call first")
        expect(member(changed.json, "contactNumber")).toBe("0900000202")
        expect(parsedBody(sim.received[0]?.body)).toEqual({ RemoveId: [9100001] })
        await sim.close()
    })
})
