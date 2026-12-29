import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import { withOneShop, simulationOptionsBase, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { SimulationContextsService } from "./simulation-context.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorOriginsService } from "./vendor-origin.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService } from "./webhook-sender.service"

const build = async () => {
    const record = vendorRecord()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const clock = mock<SimulatedClockService>()
    const sender = mock<WebhookSenderService>()
    const hex = mock<RandomHexService>()
    const origins = mock<VendorOriginsService>()
    store.vendor.mockReturnValue(record)
    origins.of.mockReturnValue("http://127.0.0.1:4911")
    sender.emit.mockReturnValue("dlv_1")
    const moduleRef = await Test.createTestingModule({
        providers: [
            SimulationContextsService,
            { provide: SIMULATION_OPTIONS, useValue: builder<SimulationOptions>(simulationOptionsBase)() },
            { provide: SimulationStoreService, useValue: store },
            { provide: SimulatedClockService, useValue: clock },
            { provide: WebhookSenderService, useValue: sender },
            { provide: RandomHexService, useValue: hex },
            { provide: VendorOriginsService, useValue: origins },
            { provide: WebhookProbeService, useValue: mock<WebhookProbeService>() },
        ],
    }).compile()
    return { contexts: moduleRef.get(SimulationContextsService), record, store, clock, sender }
}

describe("SimulationContexts", () => {
    it("gives the vendor its own state, screens, origin and webhooks", async () => {
        const { contexts, record, sender } = await build()

        const context = contexts.of("sample")
        const event = { type: "x", payload: 1 }

        expect(context.state).toBe(record.state)
        expect(context.settings).toBe(record.settings)
        expect(context.screenUrl("/x/consent?request=1")).toBe("http://127.0.0.1:4900/x/consent?request=1")
        expect(context.origin).toBe("http://127.0.0.1:4911")
        expect(context.emit(event)).toBe("dlv_1")
        expect(sender.emit).toHaveBeenCalledWith("sample", event, "tiem-mau")
    })

    it("counts a sequence on from its first number", async () => {
        const { contexts } = await build()
        const context = contexts.of("sample")

        expect([context.nextNumber("order", 1000), context.nextNumber("order", 1000)]).toEqual([1001, 1002])
    })

    it("queues later work for this vendor and saves after it", async () => {
        const { contexts, clock, store } = await build()
        const work = jest.fn()

        contexts.of("sample").after(500, work)
        await clock.schedule.mock.calls[0]?.[1]()

        expect(clock.schedule).toHaveBeenCalledWith(500, expect.any(Function), "sample/tiem-mau")
        expect(work).toHaveBeenCalledWith(expect.objectContaining({ origin: "http://127.0.0.1:4911" }))
        expect(store.touch).toHaveBeenCalled()
    })
})
