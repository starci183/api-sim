import { Test } from "@nestjs/testing"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { EZCLOUD_VENDOR, IPOS_VENDOR, keyVendor } from "./key-vendor.policy"

const SUBJECT: unique symbol = Symbol("key.vendor")

const simulation = async () => {
    const vendor = keyVendor("keys", "Keys", 0)
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
}

describe("a vendor that publishes no API", () => {
    it("keeps the two keys of each shop apart, and starts with none", async () => {
        const sim = await simulation()
        const other = await sim.openShop({ name: "Second" })

        await sim.configure({ apiKeyId: "id-1", apiKeySecret: "secret-value-1" })

        expect(sim.settings.values).toEqual({ apiKeyId: "id-1", apiKeySecret: "secret-value-1" })
        expect(other.settings.values).toEqual({ apiKeyId: "", apiKeySecret: "" })
        await sim.close()
    })

    it("keeps the secret out of the log", async () => {
        const sim = await simulation()

        await sim.configure({ apiKeySecret: "secret-value-1" })

        expect(JSON.stringify(await sim.log())).not.toContain("secret-value-1")
        await sim.close()
    })

    it("answers no call", async () => {
        const sim = await simulation()

        const answer = await sim.call("GET", "/anything")

        expect(answer.status).toBe(404)
        await sim.close()
    })

    it("is ezCloud and iPOS.vn", () => {
        expect([EZCLOUD_VENDOR.title, IPOS_VENDOR.title]).toEqual(["ezCloud", "iPOS.vn"])
        expect([...EZCLOUD_VENDOR.routes, ...IPOS_VENDOR.actions]).toEqual([])
    })
})
