import { Test } from "@nestjs/testing"
import { ControlShopService, ControlViewService, ControlWorldService } from "@modules/platform/simulation"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { EZCLOUD_VENDOR, IPOS_VENDOR } from "./key-vendor.policy"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

const SUBJECT: unique symbol = Symbol("key.vendor")
const SECRET = "typed-Qx7/WXYZ"
const FIRST = "tiem-mau"

const build = async (vendor: SimulationVendor) => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    return {
        sim: await createSimulationHarness(moduleRef, moduleRef.get<SimulationVendor>(SUBJECT)),
        shops: moduleRef.get(ControlShopService),
        view: moduleRef.get(ControlViewService),
        worlds: moduleRef.get(ControlWorldService),
    }
}

const setTo = (vendor: string, fields: Record<string, string>) => ({ places: { [vendor]: { fields } } })

afterEach(stopSimulations)

describe.each([
    ["ezcloud", EZCLOUD_VENDOR],
    ["ipos", IPOS_VENDOR],
])("%s, which publishes no API", (id, vendor) => {
    it("keeps the key id of each shop, and only says of the secret that it is set", async () => {
        const { shops } = await build(vendor)

        const changed = await shops.update(FIRST, setTo(id, { apiKeyId: "id-1", apiKeySecret: SECRET }))
        const other = await shops.create({ name: "Second" }, OPERATOR)

        expect(changed.places[id]?.fields).toEqual({ apiKeyId: "id-1" })
        expect(changed.places[id]?.secrets).toEqual({ apiKeySecret: true })
        expect(other.places[id]?.fields).toEqual({ apiKeyId: "" })
        expect(other.places[id]?.secrets).toEqual({ apiKeySecret: false })
    })

    it("lets the secret out through no shop call, view, download or log line", async () => {
        const { sim, shops, view, worlds } = await build(vendor)

        const changed = await shops.update(FIRST, setTo(id, { apiKeySecret: SECRET }))
        const said = await Promise.all([
            shops.list(OPERATOR),
            view.vendor(id),
            view.vendors(),
            worlds.file(OPERATOR, true),
            sim.log(),
        ])

        expect(JSON.stringify([changed, said])).not.toContain("WXYZ")
    })

    it("has no port, no webhook and no call", () => {
        expect([vendor.portOffset, vendor.webhook, vendor.routes, vendor.actions]).toEqual([null, null, [], []])
    })
})
