import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import { simulationOptionsBase, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"

const build = async (
    vendorBasePort: number,
    overrides: Partial<SimulationOptions> = {},
    portOffset: number | null = 2,
) => {
    const registry = mock<VendorRegistryService>()
    const vendor = simulationVendor({ portOffset, realHosts: ["a.example.com", "b.example.com"] })
    registry.get.mockReturnValue(vendor)
    registry.all.mockReturnValue([vendor])
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorOriginsService,
            {
                provide: SIMULATION_OPTIONS,
                useValue: builder<SimulationOptions>(simulationOptionsBase)({
                    vendorBasePort,
                    publicHost: "::1",
                    ...overrides,
                }),
            },
            { provide: VendorRegistryService, useValue: registry },
        ],
    }).compile()
    return moduleRef.get(VendorOriginsService)
}

describe("VendorOrigins", () => {
    it("adds the offset to the base and maps every real host", async () => {
        const origins = await build(4911)

        expect(origins.portFor("sample")).toBe(4913)
        expect(origins.table()).toEqual({
            "https://a.example.com": "http://[::1]:4913",
            "https://b.example.com": "http://[::1]:4913",
        })
    })

    it("gives each vendor its own name under a public domain", async () => {
        const origins = await build(4911, { vendorDomain: "sim.example.com" })

        expect(origins.of("sample")).toBe("https://sample.sim.example.com")
        expect(origins.table()["https://a.example.com"]).toBe("https://sample.sim.example.com")
    })

    it.each([{}, { vendorDomain: "sim.example.com" }])(
        "has no address for a vendor without a port, with %j",
        async (set) => {
            const origins = await build(4911, set, null)

            expect(origins.of("sample")).toBe("")
            expect(origins.table()).toEqual({})
        },
    )

    it("asks for a free port with base 0 and then answers the bound one", async () => {
        const origins = await build(0)

        expect(origins.portFor("sample")).toBe(0)
        origins.bind("sample", 50_123)
        expect(origins.of("sample")).toBe("http://[::1]:50123")
    })
})
