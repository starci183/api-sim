import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import { withOneShop, simulationVendor, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { HttpError, HttpErrorCode, RAW_SENDER, type RawSender } from "@modules/platform/http"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"
import { WebhookProbeService } from "./webhook-probe.service"

const build = async (webhookUrl = "http://127.0.0.1:3000/hook?a=1") => {
    const sender = mock<RawSender>()
    const address = mock<WebhookAddressService>()
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const log = mock<SimulationLogService>()
    address.check.mockResolvedValue({ ok: true, address: "127.0.0.1" })
    registry.get.mockReturnValue(simulationVendor())
    store.vendor.mockReturnValue(vendorRecord({ settings: { webhookUrl, values: {} } }))
    sender.send.mockResolvedValue({ status: 200, headers: {}, body: "1234" })
    const moduleRef = await Test.createTestingModule({
        providers: [
            WebhookProbeService,
            { provide: CLOCK, useValue: new FakeClock("2026-01-01T00:00:00.000Z") },
            { provide: RAW_SENDER, useValue: sender },
            { provide: LOGGER, useValue: mock<Logger>() },
            { provide: WebhookAddressService, useValue: address },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(WebhookProbeService), sender, address, log }
}

describe("WebhookProbeService", () => {
    it("adds the parameters to the address, calls the checked address and logs a webhook line", async () => {
        const { subject, sender, log } = await build()

        await expect(subject.probe("sample", { "hub.challenge": "1234" })).resolves.toEqual({
            status: 200,
            body: "1234",
        })

        expect(sender.send).toHaveBeenCalledWith({
            url: "http://127.0.0.1:3000/hook?a=1&hub.challenge=1234",
            method: "GET",
            headers: {},
            timeoutMs: 2000,
            address: "127.0.0.1",
        })
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ kind: "webhook", method: "GET", status: 200 }))
    })

    it("answers null without a call when no address is set", async () => {
        const { subject, sender, log } = await build("")

        await expect(subject.probe("sample", {})).resolves.toBeNull()

        expect(sender.send).not.toHaveBeenCalled()
        expect(log.add).not.toHaveBeenCalled()
    })

    it("answers null and sends nothing to a refused address", async () => {
        const { subject, sender, address, log } = await build()
        address.check.mockResolvedValue({ ok: false, unresolvable: false, sentence: "no" })

        await expect(subject.probe("sample", {})).resolves.toBeNull()

        expect(sender.send).not.toHaveBeenCalled()
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ failure: "refused", status: null }))
    })

    it("answers null when the app cannot be reached", async () => {
        const { subject, sender, log } = await build()
        sender.send.mockRejectedValue(new HttpError({ code: HttpErrorCode.Timeout }))

        await expect(subject.probe("sample", {})).resolves.toBeNull()

        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ failure: "timeout", status: null }))
    })
})
