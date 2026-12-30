import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { kiotvietWords } from "./kiotviet-words.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member, parsedBody, register } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.customer.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("/customers", () => {
    it("lists with totals only when asked and answers one with its groups", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const plain = await sim.call("GET", "/customers", { headers, query: { contactNumber: "0900000202" } })
        const full = await sim.call("GET", "/customers", { headers, query: { includeTotal: "true" } })
        const one = await sim.call("GET", "/customers/code/KH000001", { headers })
        const groups = await sim.call("GET", "/customers/group", { headers })

        expect(plain.json).toMatchObject({
            total: 1,
            data: [{ id: 9100001, name: kiotvietWords("seed.customerOne"), debt: 0 }],
        })
        expect(member(plain.json, "data", 0, "totalInvoiced")).toBeUndefined()
        expect(member(full.json, "data", 0, "totalInvoiced")).toBe(180_000)
        expect(one.json).toMatchObject({ id: 9100001, groups: kiotvietWords("seed.group"), rewardPoint: 18 })
        expect(groups.json).toMatchObject({ total: 1, data: [{ id: 2001, customerGroupDetails: [{}, {}] }] })
        await sim.close()
    })

    it("creates, changes and deletes, and sends the webhooks", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "customer.update", "customer.delete")

        const made = await sim.call("POST", "/customers", { headers, json: { name: "New Person" } })
        const changed = await sim.call("PUT", "/customers/9100011", { headers, json: { comments: "Call first" } })
        const gone = await sim.call("DELETE", "/customers/9100011", { headers })
        const after = await sim.call("GET", "/customers", { headers, query: { includeRemoveIds: "true" } })

        expect(made.json).toMatchObject({ id: 9100011, code: "KH000011", name: "New Person" })
        expect(changed.json).toMatchObject({ name: "New Person", comments: "Call first" })
        expect(gone.json).toEqual({ message: kiotvietWords("message.deleted") })
        expect(after.json).toMatchObject({ total: 2, removeId: [9100011] })
        expect(sim.received.map((hook) => member(parsedBody(hook.body), "Notifications", 0, "Action"))).toEqual([
            "customer.update.700123",
            "customer.update.700123",
            undefined,
        ])
        expect(sim.received[2]?.body).toBe('{"RemoveId":[9100011]}')
        await sim.close()
    })

    it("refuses a nameless customer, half an organisation and a taken code", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        const post = (json: unknown) => sim.call("POST", "/customers", { headers, json })

        const answers = [
            await post({}),
            await post({ name: "A", type: 1 }),
            await post({ name: "A", code: "KH000001" }),
        ]
        const missing = await sim.call("PUT", "/customers/1", { headers, json: {} })

        expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400])
        expect(missing.status).toBe(404)
        await sim.close()
    })
})
