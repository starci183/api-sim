import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { kiotvietWords } from "./kiotviet-words.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.catalog.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the read-only calls", () => {
    it("lists the branches, only the active ones unless asked", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const active = await sim.call("GET", "/branches", { headers })
        const stopped = await sim.call("GET", "/branches", { headers, query: { status: "0" } })

        expect(active.json).toMatchObject({
            removedIds: [],
            total: 2,
            data: [
                { id: 41001, branchName: kiotvietWords("seed.branchMain"), retailerId: 700123, status: 1 },
                { id: 41002 },
            ],
        })
        expect(member(stopped.json, "total")).toBe(0)
        await sim.close()
    })

    it("lists products with their stock and finds one by id and by code", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const listed = await sim.call("GET", "/products", { headers, query: { name: "sen" } })
        const byId = await sim.call("GET", "/products/5200002", { headers })
        const byCode = await sim.call("GET", "/products/code/SP000002", { headers })
        const none = await sim.call("GET", "/products/9", { headers })

        expect(listed.json).toMatchObject({
            total: 1,
            removeId: [],
            data: [{ id: 5200001, basePrice: 90_000, inventories: [{ branchId: 41001, onHand: 34 }] }],
        })
        expect(byId.json).toEqual(byCode.json)
        expect(none.status).toBe(404)
        await sim.close()
    })

    it("answers stock on hand, categories, staff, bank accounts and settings", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        const read = (path: string) => sim.call("GET", path, { headers })

        const answers = await Promise.all(
            ["/productOnHands", "/categories", "/users", "/BankAccounts", "/settings"].map(read),
        )

        expect(answers[0]?.json).toMatchObject({ total: 3 })
        expect(answers[1]?.json).toMatchObject({
            data: [{ categoryId: 310001, categoryName: kiotvietWords("seed.categoryDrink") }, {}],
        })
        expect(answers[2]?.json).toMatchObject({ data: [{ id: 8001, userName: "thungan" }, {}] })
        expect(answers[3]?.json).toMatchObject({ data: [{ bankName: "Vietcombank", accountNumber: "0000111122" }] })
        expect(answers[4]?.json).toMatchObject({ AllowSellWhenOutStock: true, ManagerCustomerByBranch: false })
        await sim.close()
    })
})
