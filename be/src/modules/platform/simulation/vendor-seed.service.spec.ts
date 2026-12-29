import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import { simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { RandomHexService } from "./random-hex.service"
import { VendorSeedService } from "./vendor-seed.service"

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

        const record = seed.fresh(simulationVendor())

        expect(record.settings).toEqual({ webhookUrl: "", values: { apiKey: "key_beef", auth: "key" } })
        expect(record.state).toEqual({ seededAt: "2026-01-01T00:00:00.000Z", items: [] })
    })

    it("keeps the settings it is given and fills a missing field", async () => {
        const seed = await build()

        const record = seed.fresh(simulationVendor(), {
            webhookUrl: "http://127.0.0.1:1/h",
            values: { apiKey: "mine" },
        })

        expect(record.settings).toEqual({ webhookUrl: "http://127.0.0.1:1/h", values: { apiKey: "mine", auth: "key" } })
    })
})
