import type { SimulationOptions } from "./simulation.options"
import { builder } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { simulationOptionsBase, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { SimulationErrorCode } from "./errors/simulation.error"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { VendorRegistryService } from "./vendor-registry.service"

const build = async (
    vendors = [simulationVendor(), simulationVendor({ id: "other", portOffset: 1, realHosts: ["b.test"] })],
) => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorRegistryService,
            { provide: SIMULATION_OPTIONS, useValue: builder<SimulationOptions>(simulationOptionsBase)({ vendors }) },
        ],
    }).compile()
    return moduleRef.get(VendorRegistryService)
}

describe("VendorRegistry", () => {
    it("finds a vendor, joins the real hosts and refuses an unknown id", async () => {
        const registry = await build()

        expect(registry.get("other").portOffset).toBe(1)
        expect(registry.realHosts()).toEqual(["api.vendor.example.com", "b.test"])
        expect(() => registry.get("none")).toThrow(SimulationErrorCode.NotFound)
    })

    it("takes any number of vendors without a port", async () => {
        const registry = await build([
            simulationVendor({ portOffset: null }),
            simulationVendor({ id: "other", portOffset: null }),
        ])

        expect(registry.all()).toHaveLength(2)
    })

    it("stops the boot when two vendors share a port", async () => {
        await expect(build([simulationVendor(), simulationVendor({ id: "other" })])).rejects.toMatchObject({
            code: SimulationErrorCode.VendorClash,
        })
    })
})
