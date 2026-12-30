import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import {
    withOneShop,
    simulationVendor,
    storedDelivery,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { HttpError, HttpErrorCode, RAW_SENDER, type RawSender } from "@modules/platform/http"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"
import { WebhookAttemptService } from "./webhook-attempt.service"

const NOW = "2026-01-01T00:00:00.000Z"

const build = async () => {
    const sender = mock<RawSender>()
    const address = mock<WebhookAddressService>()
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const log = mock<SimulationLogService>()
    const logger = mock<Logger>()
    address.check.mockResolvedValue({ ok: true, address: "127.0.0.1" })
    registry.get.mockReturnValue(simulationVendor())
    store.vendor.mockReturnValue(vendorRecord())
    log.mask.mockImplementation((text) => text)
    sender.send.mockResolvedValue({ status: 200, headers: {}, body: "ok" })
    const moduleRef = await Test.createTestingModule({
        providers: [
            WebhookAttemptService,
            { provide: CLOCK, useValue: new FakeClock(NOW) },
            { provide: RAW_SENDER, useValue: sender },
            { provide: LOGGER, useValue: logger },
            { provide: WebhookAddressService, useValue: address },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(WebhookAttemptService), sender, address, log, logger, registry }
}

describe("WebhookAttempt", () => {
    it("signs with the real time and sends the stored bytes to the checked address", async () => {
        const { subject, sender, log } = await build()

        const tried = await subject.send(storedDelivery())

        expect(sender.send).toHaveBeenCalledWith({
            url: "http://127.0.0.1:3000/hook",
            method: "POST",
            headers: {
                "content-type": "application/json",
                "x-sample-time": "1767225600",
                authorization: "Apikey key_example",
            },
            body: Buffer.from('{"id":1}'),
            timeoutMs: 2000,
            address: "127.0.0.1",
        })
        expect(tried).toEqual({
            receipt: { status: 200, body: "ok" },
            verdict: { ok: true },
            attempt: { number: 1, at: NOW, status: 200, durationMs: 0, failure: null, responseBody: "ok" },
        })
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ signedText: '1767225600.{"id":1}' }))
    })

    it("tells the signer which try it is: a retry counts, a second copy does not", async () => {
        const seen: Array<number> = []
        const vendor = simulationVendor()
        const { webhook } = vendor
        const { subject, registry } = await build()
        registry.get.mockReturnValue({
            ...vendor,
            webhook: webhook && {
                ...webhook,
                sign: (input) => {
                    seen.push(input.attempt)
                    return webhook.sign(input)
                },
            },
        })

        await subject.send(storedDelivery())
        await subject.send(storedDelivery())
        await subject.send(storedDelivery({ retries: 2 }))

        expect(seen).toEqual([1, 1, 3])
    })

    it("sends nothing to a refused address and never retries it", async () => {
        const { subject, sender, address } = await build()
        address.check.mockResolvedValue({ ok: false, unresolvable: false, sentence: "no" })

        const tried = await subject.send(storedDelivery())

        expect(sender.send).not.toHaveBeenCalled()
        expect(tried).toMatchObject({ verdict: { ok: false, failure: "refused", retry: false }, receipt: null })
    })

    it.each([
        [HttpErrorCode.Timeout, "timeout"],
        [HttpErrorCode.Network, "connection"],
    ])("turns %s into %s and follows the vendor on retrying", async (code, failure) => {
        const { subject, sender } = await build()
        sender.send.mockRejectedValue(new HttpError({ code }))

        const tried = await subject.send(storedDelivery())

        expect(tried.verdict).toEqual({ ok: false, failure, retry: true })
    })
})

describe("WebhookAttempt and how long it waits", () => {
    it("waits as long as the vendor says for this event", async () => {
        const vendor = simulationVendor()
        const { webhook } = vendor
        const { subject, sender, registry } = await build()
        registry.get.mockReturnValue({ ...vendor, webhook: webhook && { ...webhook, timeoutOf: () => 4000 } })

        await subject.send(storedDelivery())

        expect(sender.send.mock.calls[0]?.[0].timeoutMs).toBe(4000)
    })
})

describe("WebhookAttempt with a broken vendor", () => {
    it("logs a signer that throws and gives the delivery up", async () => {
        const { subject, sender, logger } = await build()
        const failure = new Error("bad vendor")
        sender.send.mockRejectedValue(failure)

        const tried = await subject.send(storedDelivery())

        expect(tried.verdict).toEqual({ ok: false, failure: "connection", retry: false })
        expect(logger.error).toHaveBeenCalledWith("platform.simulation.webhook.failed", failure, expect.anything())
    })
})
