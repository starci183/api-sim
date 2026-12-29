import { noActionInput } from "./action-input.schema"
import type { SimulationActionResult } from "./simulation.contracts"
import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import {
    withOneShop,
    simulationVendor,
    storedDelivery,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { ControlActionService } from "./control-action.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { SimulationContextsService } from "./simulation-context.service"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookSenderService } from "./webhook-sender.service"

const build = async () => {
    const run = jest
        .fn<SimulationActionResult, [unknown, unknown]>()
        .mockReturnValue({ deliveryIds: ["dlv_1"], result: 1 })
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const sender = mock<WebhookSenderService>()
    const log = mock<SimulationLogService>()
    registry.get.mockReturnValue(
        simulationVendor({ actions: [{ name: "do", summary: "Does it.", input: noActionInput, example: {}, run }] }),
    )
    store.vendor.mockReturnValue(vendorRecord({ deliveries: [storedDelivery({ state: "delivered" })] }))
    sender.replay.mockResolvedValue(storedDelivery())
    log.mask.mockImplementation((text) => text.replace("hook", "****"))
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlActionService,
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: SimulationContextsService, useValue: mock<SimulationContextsService>() },
            { provide: WebhookSenderService, useValue: sender },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(ControlActionService), run, log, sender }
}

describe("ControlActionService", () => {
    it("runs a known action with its input and logs it", async () => {
        const { subject, run, log } = await build()

        await expect(subject.run("sample", "do", { a: 1 })).resolves.toEqual({ deliveryIds: ["dlv_1"], result: 1 })

        const [received]: Array<unknown> = run.mock.calls[0] ?? []
        expect(received).toEqual({ a: 1 })
        expect(log.control).toHaveBeenCalledWith("sample", "POST", "/_sim/sample/do", { a: 1 }, "tiem-mau")
    })

    it("answers not found for an unknown action", async () => {
        const { subject } = await build()

        await expect(subject.run("sample", "none", {})).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
    })

    it("replays and shows the delivery without its stored bytes", async () => {
        const { subject, sender } = await build()

        const shown = await subject.replay("dlv_1")

        expect(sender.replay).toHaveBeenCalledWith("dlv_1")
        expect(shown).toMatchObject({ state: "delivered", url: "http://127.0.0.1:3000/****" })
        expect(shown).not.toHaveProperty("body")
    })
})
