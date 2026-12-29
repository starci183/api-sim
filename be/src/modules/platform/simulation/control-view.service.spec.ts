import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import {
    simulationOptionsBase,
    simulationVendor,
    storedDelivery,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { ControlViewService } from "./control-view.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"

const build = async () => {
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    const origins = mock<VendorOriginsService>()
    const log = mock<SimulationLogService>()
    registry.all.mockReturnValue([simulationVendor()])
    registry.get.mockReturnValue(simulationVendor())
    store.vendor.mockReturnValue(vendorRecord({ deliveries: [storedDelivery()] }))
    origins.of.mockReturnValue("http://127.0.0.1:4911")
    log.read.mockReturnValue({ entries: [], last: 3 })
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlViewService,
            {
                provide: SIMULATION_OPTIONS,
                useValue: builder<SimulationOptions>(simulationOptionsBase)({ version: "1.2.3" }),
            },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: VendorOriginsService, useValue: origins },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return moduleRef.get(ControlViewService)
}

describe("ControlViewService", () => {
    it("answers health and the short list", async () => {
        const view = await build()

        await expect(view.health()).resolves.toEqual({ status: "ok", version: "1.2.3" })
        await expect(view.vendors()).resolves.toEqual([
            {
                id: "sample",
                title: "Sample",
                origin: "http://127.0.0.1:4911",
                mode: { mode: "normal", errorKind: "before", remaining: null },
                retrySpeed: "real",
                webhookUrl: "",
            },
        ])
        await expect(view.lines({ after: 1 })).resolves.toEqual({ entries: [], last: 3 })
    })

    it("shows one vendor with its keys and without the stored bytes of a delivery", async () => {
        const view = await build()

        const shown = await view.vendor("sample")

        expect(shown.settings.values.apiKey).toBe("key_example")
        expect(Object.keys(shown.deliveries[0] ?? {})).toEqual([
            "id",
            "vendor",
            "type",
            "url",
            "state",
            "attempts",
            "nextAttemptAt",
            "scheduleIsPublished",
        ])
    })
})
