import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.shop.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

const basic = (sim: SimulationHarness) => ({
    authorization: `Basic ${Buffer.from(`${sim.settings.values.apiKey ?? ""}:${sim.settings.values.apiSecret ?? ""}`).toString("base64")}`,
})

const storeName = (json: unknown): unknown => (isRecord(json) && isRecord(json.store) ? json.store.name : null)

const storeDomain = (json: unknown): unknown => (isRecord(json) && isRecord(json.store) ? json.store.domain : null)

afterEach(stopSimulations)

describe("two shops at Sapo", () => {
    it("answers each key with its own shop, and only below its own address", async () => {
        const sim = await build()
        const other = await sim.openShop({ name: "Second shop" })
        const mine = await sim.call("GET", "/admin/store.json", { headers: basic(sim) })
        const theirs = await other.call("GET", `/${other.shop}/admin/store.json`, { headers: basic(other) })
        const crossed = await sim.call("GET", `/${other.shop}/admin/store.json`, { headers: basic(sim) })
        const orders = await other.call("GET", "/admin/orders.json", { headers: basic(other) })
        await sim.close()
        expect([storeName(mine.json), storeName(theirs.json), crossed.status]).toEqual([
            expect.stringMatching(/\S/),
            "Second shop",
            404,
        ])
        expect([storeDomain(mine.json), storeDomain(theirs.json)]).toEqual([
            "tiem-mau.mysapo.net",
            `${other.shop}.mysapo.net`,
        ])
        expect(orders.json).toEqual({ orders: [] })
    })
})
