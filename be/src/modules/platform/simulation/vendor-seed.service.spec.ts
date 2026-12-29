import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import { simulationVendor, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { RandomHexService } from "./random-hex.service"
import type { SimulationOpening } from "@modules/platform/simulation-vendor"
import { SAMPLE_SHOP } from "./shop.policy"
import { VendorSeedService } from "./vendor-seed.service"

const OPENING: SimulationOpening = { shop: SAMPLE_SHOP, place: null, part: "", content: "sample" }

const build = async () => {
    const hex = mock<RandomHexService>()
    hex.of.mockReturnValue("beef")
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorSeedService,
            { provide: CLOCK, useValue: new FakeClock("2026-01-01T00:00:00.000Z") },
            { provide: RandomHexService, useValue: hex },
        ],
    }).compile()
    return moduleRef.get(VendorSeedService)
}

describe("VendorSeed", () => {
    it("makes the first settings, a random key with its prefix among them", async () => {
        const seed = await build()

        const record = seed.fresh(simulationVendor(), OPENING)

        expect(record.settings).toEqual({ webhookUrl: "", values: { apiKey: "key_beef", auth: "key" } })
        expect(record.state).toEqual({ seededAt: "2026-01-01T00:00:00.000Z", items: [] })
    })

    it("keeps the settings it is given and fills a missing field", async () => {
        const seed = await build()

        const settings = { webhookUrl: "http://127.0.0.1:1/h", values: { apiKey: "mine" } }

        const record = seed.fresh(simulationVendor(), OPENING, vendorRecord({ settings }))

        expect(record.settings).toEqual({ webhookUrl: "http://127.0.0.1:1/h", values: { apiKey: "mine", auth: "key" } })
    })

    it("gives a record of an older version the parts it lacks and leaves what it holds", async () => {
        const seed = await build()
        const record = { ...seed.fresh(simulationVendor(), OPENING), state: { items: ["mine"] } }

        seed.complete(simulationVendor(), OPENING, record)

        expect(record.state).toEqual({ seededAt: "2026-01-01T00:00:00.000Z", items: ["mine"] })
    })

    it("leaves a state that is no object as it is", async () => {
        const seed = await build()
        const record = { ...seed.fresh(simulationVendor(), OPENING), state: 7 }

        seed.complete(simulationVendor(), OPENING, record)

        expect(record.state).toBe(7)
    })

    it("gives another shop a number of its own where the sample has a fixed one", async () => {
        const seed = await build()
        const vendor = simulationVendor({
            settings: [{ key: "appId", kind: "text", initial: "900", initialElsewhere: { prefix: "9", digits: 6 } }],
        })
        const shop = { ...SAMPLE_SHOP, id: "second" }

        const sample = seed.fresh(vendor, OPENING)
        const other = seed.fresh(vendor, { ...OPENING, shop })

        expect(sample.settings.values.appId).toBe("900")
        expect(other.settings.values.appId).toMatch(/^9\d{6}$/)
    })

    it("makes a value that goes on after its number", async () => {
        const seed = await build()
        const initialElsewhere = { prefix: "7", digits: 4, tail: { prefix: ":x_", hex: 6 } }
        const vendor = simulationVendor({ settings: [{ key: "key", kind: "text", initial: "k", initialElsewhere }] })

        const { settings } = seed.fresh(vendor, { ...OPENING, shop: { ...SAMPLE_SHOP, id: "second" } })

        expect(settings.values.key).toMatch(/^7\d{4}:x_/)
    })

    it("lets the vendor carry its tokens over and dress the data as the shop", async () => {
        const seed = await build()
        const keep = jest.fn()
        const dress = jest.fn()
        const old = vendorRecord({ state: { token: "t" } })

        const record = seed.fresh(simulationVendor({ keep, dress }), OPENING, old)

        expect(keep).toHaveBeenCalledWith({ token: "t" }, record.state)
        expect(dress).toHaveBeenCalledWith(record.state, SAMPLE_SHOP, null)
    })
})
