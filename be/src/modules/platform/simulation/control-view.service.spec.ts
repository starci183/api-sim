import { noActionInput } from "./action-input.schema"
import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import {
    simulationOptionsBase,
    simulationVendor,
    storedDelivery,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { ControlViewService, shownDelivery } from "./control-view.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"

const sampleAction = {
    name: "poke",
    summary: "Pokes.",
    input: noActionInput,
    example: {},
    run: () => ({ deliveryIds: [], result: {} }),
}

const build = async () => {
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    const origins = mock<VendorOriginsService>()
    const log = mock<SimulationLogService>()
    registry.all.mockReturnValue([simulationVendor({ actions: [sampleAction] })])
    registry.get.mockReturnValue(simulationVendor({ actions: [sampleAction] }))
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
            "retriesLeft",
        ])
    })

    it.each([
        { state: "waiting", retries: 1, left: 1 },
        { state: "waiting", retries: 2, left: 0 },
        { state: "waiting", retries: 5, left: 0 },
        { state: "delivered", retries: 0, left: 0 },
        { state: "failed", retries: 1, left: 0 },
    ] as const)("counts $left retries left for a $state delivery after $retries", ({ state, retries, left }) => {
        expect(shownDelivery(storedDelivery({ state, retries }), [1000, 2000]).retriesLeft).toBe(left)
    })

    it("answers the form of an action without its words, and the list with them", async () => {
        const view = await build()

        const [form] = await view.forms()
        const [action] = await view.actions("sample")

        expect(form === undefined ? [] : Object.keys(form)).toEqual([
            "id",
            "vendor",
            "method",
            "path",
            "input",
            "example",
        ])
        expect(action).toEqual({ ...form, action: "poke", summary: "Pokes." })
    })
})
