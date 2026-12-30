import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.shop.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

const read = (sim: SimulationHarness, token: string) =>
    sim.call("GET", "/com/shop.json", { headers: { authorization: `Bearer ${token}` } })

const shopName = (json: unknown): unknown => (isRecord(json) && isRecord(json.shop) ? json.shop.name : null)

const shopDomain = (json: unknown): unknown => (isRecord(json) && isRecord(json.shop) ? json.shop.domain : null)

afterEach(stopSimulations)

describe("two shops at Haravan", () => {
    it("answers each token with its own shop, its own data and its own address", async () => {
        const sim = await build()
        const other = await sim.openShop({ name: "Second shop" })
        const mine = await read(sim, sim.settings.values.accessToken ?? "")
        const theirs = await read(other, other.settings.values.accessToken ?? "")
        const orders = await other.call("GET", "/com/orders.json", {
            headers: { authorization: `Bearer ${other.settings.values.accessToken ?? ""}` },
        })
        await other.act("web-order", { profileId: "p-an" })
        await sim.close()
        expect([shopName(mine.json), shopName(theirs.json)]).toEqual([expect.stringMatching(/\S/), "Second shop"])
        expect([shopDomain(mine.json), shopDomain(theirs.json)]).toEqual([
            "tiem-mau.myharavan.com",
            `${other.shop}.myharavan.com`,
        ])
        expect(orders.json).toEqual({ orders: [] })
        expect(sim.received.every(({ path }) => path === `/webhook/${other.shop}`)).toBe(true)
    })
})
