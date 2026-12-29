import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const get = (sim: SimulationHarness, path: string, token = sim.settings.values.apiToken) =>
    sim.call("GET", path, { headers: { authorization: `Bearer ${token}` } })

const SUBJECT: unique symbol = Symbol("sepay.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the SePay user API", () => {
    it("answers 401 to a wrong or missing token", async () => {
        const sim = await build()

        const wrong = await get(sim, "/userapi/transactions/list", "nope")
        const missing = await sim.call("GET", "/userapi/transactions/list")

        expect([wrong.status, missing.status]).toEqual([401, 401])
        await sim.close()
    })

    it("answers 429 with the retry header to the third call within a second, and serves again after it", async () => {
        const sim = await build()
        const path = "/userapi/transactions/count"

        const served = [await get(sim, path), await get(sim, path)]
        const limited = await get(sim, path)
        await sim.forward(1000)
        const later = await get(sim, path)

        expect(served.map((answer) => answer.status)).toEqual([200, 200])
        expect(limited.status).toBe(429)
        expect(limited.headers["x-sepay-userapi-retry-after"]).toBe("1")
        expect(later.status).toBe(200)
        await sim.close()
    })

    it("counts, shows details and the bank accounts, and answers 404 to an unknown id", async () => {
        const sim = await build()
        const read = async (path: string) => {
            await sim.forward(1000)
            return get(sim, path)
        }

        expect((await read("/userapi/transactions/count?since_id=1002")).json).toMatchObject({ count_transactions: 2 })
        expect((await read("/userapi/transactions/details/1001")).json).toMatchObject({
            transaction: { id: "1001", bank_account_id: "1", amount_in: "350000.00" },
        })
        expect((await read("/userapi/transactions/details/9")).status).toBe(404)
        expect((await read("/userapi/bankaccounts/count")).json).toMatchObject({ count_bankaccounts: 2 })
        expect((await read("/userapi/bankaccounts/details/2")).json).toMatchObject({
            bankaccount: { id: "2", accumulated: "1000000.00", bank_short_name: "MBBank" },
        })
        expect((await read("/userapi/bankaccounts/list?limit=1")).json).toMatchObject({ bankaccounts: [{ id: "1" }] })
        expect((await read("/userapi/bankaccounts/details/7")).status).toBe(404)
        expect((await read("/userapi/unknown")).status).toBe(404)
        await sim.close()
    })
})
