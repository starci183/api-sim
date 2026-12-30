import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { Test } from "@nestjs/testing"
import { ControlSetupService } from "@modules/platform/simulation"
import { connectedHeaders, member } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.vendor.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return {
        sim: await createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT)),
        setup: moduleRef.get(ControlSetupService),
    }
}

afterEach(stopSimulations)

describe("KiotViet with two shops", () => {
    it("gives each shop its own keys, store name and data", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const [one, two] = [await connectedHeaders(sim), await connectedHeaders(other)]

        const first = await sim.call("GET", "/customers", { headers: one })
        const second = await sim.call("GET", "/customers", { headers: two })
        const crossed = await sim.call("GET", "/customers", { headers: { ...two, retailer: one.retailer ?? "" } })

        expect(two.retailer).toMatch(/^cuahang\d{6}$/)
        expect([member(first.json, "total"), member(second.json, "total"), crossed.status]).toEqual([2, 0, 401])
        await sim.close()
    })

    it("keeps the token and the webhooks over a reset of the data", async () => {
        const { sim, setup } = await build()
        const headers = await connectedHeaders(sim)
        await sim.call("POST", "/webhooks", {
            headers,
            json: { Webhook: { Type: "stock.update", Url: sim.webhookUrl } },
        })

        await sim.act("delete-customer", { customerId: "9100002" })
        await setup.reset()
        const hooks = await sim.call("GET", "/webhooks", { headers })
        const customers = await sim.call("GET", "/customers", { headers })

        expect([member(hooks.json, "total"), member(customers.json, "total")]).toEqual([1, 2])
        await sim.close()
    })

    it("answers its own 500, the expired token and an unknown path, and takes a new token after expiry", async () => {
        const { sim } = await build()
        const headers = await connectedHeaders(sim)

        const unknown = await sim.call("GET", "/returns", { headers })
        await sim.setMode("error", { times: 1 })
        const broken = await sim.call("GET", "/branches", { headers })
        await sim.setMode("expired")
        const expired = await sim.call("GET", "/branches", { headers })
        const again = await sim.call("GET", "/branches", { headers: await connectedHeaders(sim) })

        expect([unknown.status, broken.status, expired.status, again.status]).toEqual([404, 500, 401, 200])
        await sim.close()
    })
})
