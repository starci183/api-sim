import { noActionInput } from "@modules/platform/simulation-vendor"
import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import {
    withOneShop,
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
    withOneShop(store)
    const origins = mock<VendorOriginsService>()
    const log = mock<SimulationLogService>()
    registry.all.mockReturnValue([simulationVendor({ actions: [sampleAction] })])
    registry.get.mockReturnValue(simulationVendor({ actions: [sampleAction] }))
    store.vendor.mockReturnValue(vendorRecord({ deliveries: [storedDelivery()] }))
    origins.of.mockReturnValue("http://127.0.0.1:4911")
    log.read.mockReturnValue({ run: "run-1", entries: [], last: 3 })
    log.mask.mockImplementation((text) => text.replace("hook", "****"))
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
                hasApi: true,
                hasWebhook: true,
                webhookBy: "setting",
                accountForm: null,
                shop: "tiem-mau",
                title: "Sample",
                origin: "http://127.0.0.1:4911",
                mode: { mode: "normal", errorKind: "before", remaining: null },
                retrySpeed: "real",
                webhookUrl: "",
            },
        ])
        await expect(view.lines({ after: 1 })).resolves.toEqual({ run: "run-1", entries: [], last: 3 })
    })

    it("shows one vendor with its keys and without the stored bytes of a delivery", async () => {
        const view = await build()

        const shown = await view.vendor("sample")

        expect(shown.settings.values.apiKey).toBe("key_example")
        expect(shown.deliveries[0]?.url).toBe("http://127.0.0.1:3000/****")
        expect(Object.keys(shown.deliveries[0] ?? {})).toEqual([
            "id",
            "vendor",
            "shop",
            "type",
            "url",
            "state",
            "attempts",
            "nextAttemptAt",
            "scheduleIsPublished",
            "retriesLeft",
        ])
    })

    const planned = "2026-01-01T00:01:00.000Z"

    it.each([
        { moment: "the first try", state: "sending", retries: 0, nextAttemptAt: null, left: 3 },
        { moment: "after the first failure", state: "waiting", retries: 1, nextAttemptAt: planned, left: 3 },
        { moment: "while the first retry is sent", state: "sending", retries: 1, nextAttemptAt: null, left: 2 },
        { moment: "in the middle", state: "waiting", retries: 2, nextAttemptAt: planned, left: 2 },
        { moment: "with the last retry waiting", state: "waiting", retries: 3, nextAttemptAt: planned, left: 1 },
        { moment: "while the last retry is sent", state: "sending", retries: 3, nextAttemptAt: null, left: 0 },
        { moment: "delivered", state: "delivered", retries: 1, nextAttemptAt: null, left: 0 },
        { moment: "failed", state: "failed", retries: 3, nextAttemptAt: null, left: 0 },
    ] as const)("counts $left retries left $moment", ({ state, retries, nextAttemptAt, left }) => {
        const delivery = storedDelivery({ state, retries, nextAttemptAt })

        expect(shownDelivery(delivery, [1000, 2000, 3000], (text) => text).retriesLeft).toBe(left)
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
            "query",
            "input",
            "example",
        ])
        expect(action).toEqual({ ...form, action: "poke", summary: "Pokes." })
    })
})
