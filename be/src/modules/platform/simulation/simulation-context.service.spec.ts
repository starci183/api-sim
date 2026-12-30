import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import { withOneShop, simulationOptionsBase, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { SimulationContextsService } from "./simulation-context.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { ShopPicturesService } from "./shop-picture.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorWaitsService } from "./vendor-wait.service"
import { VendorWebhooksService } from "./vendor-webhook.service"

const build = async () => {
    const record = vendorRecord()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const clock = mock<SimulatedClockService>()
    const webhooks = mock<VendorWebhooksService>()
    const waits = mock<VendorWaitsService>()
    const hex = mock<RandomHexService>()
    const activity = mock<SimActivityService>()
    const origins = mock<VendorOriginsService>()
    const pictures = mock<ShopPicturesService>()
    store.vendor.mockReturnValue(record)
    origins.of.mockReturnValue("http://127.0.0.1:4911")
    webhooks.emit.mockReturnValue("dlv_1")
    const moduleRef = await Test.createTestingModule({
        providers: [
            SimulationContextsService,
            { provide: SIMULATION_OPTIONS, useValue: builder<SimulationOptions>(simulationOptionsBase)() },
            { provide: SimulationStoreService, useValue: store },
            { provide: SimulatedClockService, useValue: clock },
            { provide: VendorWebhooksService, useValue: webhooks },
            { provide: VendorWaitsService, useValue: waits },
            { provide: RandomHexService, useValue: hex },
            { provide: SIM_ACTIVITY, useValue: activity },
            { provide: VendorOriginsService, useValue: origins },
            { provide: ShopPicturesService, useValue: pictures },
        ],
    }).compile()
    return {
        contexts: moduleRef.get(SimulationContextsService),
        record,
        store,
        clock,
        webhooks,
        waits,
        activity,
        pictures,
    }
}

describe("SimulationContexts", () => {
    it("gives the vendor its own state, screens, origin and webhooks", async () => {
        const { contexts, record, webhooks } = await build()

        const context = contexts.of("sample")
        const event = { type: "x", payload: 1 }

        expect(context.state).toBe(record.state)
        expect(context.settings).toBe(record.settings)
        expect(context.screenUrl("/x/consent?request=1")).toBe("http://127.0.0.1:4900/x/consent?request=1")
        expect(context.origin).toBe("http://127.0.0.1:4911")
        expect(context.emit(event)).toBe("dlv_1")
        expect(webhooks.emit).toHaveBeenCalledWith("sample", event, "tiem-mau")
    })

    it("tells of a change only once the delayed work has run", async () => {
        const { contexts, clock, activity } = await build()
        const work = jest.fn()

        contexts.of("sample").after(1000, work)
        const before = activity.publish.mock.calls.length
        await clock.schedule.mock.calls[0]?.[1]()

        expect(before).toBe(0)
        expect(work).toHaveBeenCalledTimes(1)
        expect(activity.publish.mock.calls).toEqual([
            [{ type: "state", vendor: "sample", shop: "tiem-mau", what: "later", id: null }],
        ])
    })
})

describe("SimulationContexts numbers, waits and time", () => {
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

    it("points the webhooks, gives retries up and keeps a line, all for this connection", async () => {
        const { contexts, webhooks, waits } = await build()
        const context = contexts.of("sample", "second:part")
        const target = { webhookUrl: "http://127.0.0.1:3000/h", values: { key: "v" } }
        const line = { target: "/x", requestBody: "", response: { status: 200 } }
        webhooks.point.mockResolvedValue("no")

        await expect(context.pointWebhook(target)).resolves.toBe("no")
        context.dropRetries()
        context.recordCall(line)
        context.wake()

        expect(webhooks.point).toHaveBeenCalledWith("sample", target, "second:part")
        expect(webhooks.dropRetries).toHaveBeenCalledWith("sample", "second:part")
        expect(webhooks.recordCall).toHaveBeenCalledWith("sample", line, "second:part")
        expect(waits.wake).toHaveBeenCalledWith("sample/second:part")
    })

    it.each([
        { isWoken: true, isOver: false },
        { isWoken: false, isOver: true },
    ])("goes on after a wait with the data as it is then, over: $isOver", async ({ isWoken, isOver }) => {
        const { contexts, store, waits } = await build()
        const fresh = vendorRecord({ state: { items: ["new"] } })
        waits.wait.mockImplementation(() => {
            store.vendor.mockReturnValue(fresh)
            return Promise.resolve(isWoken)
        })

        const seen = await contexts.of("sample").waitFor(30, (context, over) => [context.state, over])

        expect(seen).toEqual([{ items: ["new"] }, isOver])
        expect(waits.wait).toHaveBeenCalledWith("sample/tiem-mau", 30)
    })

    it("hands the sender its own maker of contexts", async () => {
        const { webhooks, record } = await build()

        expect(webhooks.useContexts.mock.calls[0]?.[0]("sample", "tiem-mau").state).toBe(record.state)
    })
})

describe("the pictures of a shop", () => {
    it("hands over the bytes of a kept picture, and nothing for one that is gone", async () => {
        const { contexts, pictures } = await build()
        const bytes = Buffer.from("picture")
        pictures.find.mockResolvedValueOnce({ type: "image/png", bytes }).mockResolvedValueOnce(null)
        const context = contexts.of("sample")

        expect([await context.pictureBytes("a"), await context.pictureBytes("b")]).toEqual([bytes, null])
        expect(pictures.find).toHaveBeenCalledWith("a")
    })
})
