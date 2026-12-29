import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorWebhooksService } from "./vendor-webhook.service"
import { WebhookAddressService } from "./webhook-address.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService } from "./webhook-sender.service"

const SHOP = "tiem-mau"
const HOOK = "http://127.0.0.1:3000/hook"

const build = async () => {
    const record = vendorRecord({ settings: { webhookUrl: "http://127.0.0.1:1/old", values: { key: "k", name: "n" } } })
    const store = mock<SimulationStoreService>()
    const address = mock<WebhookAddressService>()
    const sender = mock<WebhookSenderService>()
    const probes = mock<WebhookProbeService>()
    const log = mock<SimulationLogService>()
    store.vendor.mockReturnValue(record)
    address.check.mockResolvedValue({ ok: true, address: "127.0.0.1" })
    sender.emit.mockReturnValue("dlv_1")
    probes.probe.mockResolvedValue({ status: 200, body: "yes" })
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorWebhooksService,
            { provide: SimulationStoreService, useValue: store },
            { provide: WebhookAddressService, useValue: address },
            { provide: WebhookSenderService, useValue: sender },
            { provide: WebhookProbeService, useValue: probes },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(VendorWebhooksService), record, address, sender, probes, log }
}

describe("VendorWebhooksService", () => {
    it("sets the address with its values and gives the old retries up", async () => {
        const { subject, record, sender } = await build()

        await expect(subject.point("sample", { webhookUrl: HOOK, values: { key: "new" } }, SHOP)).resolves.toBeNull()

        expect(record.settings).toEqual({ webhookUrl: HOOK, values: { key: "new", name: "n" } })
        expect(sender.dropRetries).toHaveBeenCalledWith("sample", SHOP)
    })

    it("says why an address is refused and changes nothing", async () => {
        const { subject, record, address, sender } = await build()
        address.check.mockResolvedValue({ ok: false, unresolvable: false, sentence: "Not there." })

        await expect(subject.point("sample", { webhookUrl: HOOK, values: { key: "new" } }, SHOP)).resolves.toBe(
            "Not there.",
        )

        expect(record.settings).toEqual({ webhookUrl: "http://127.0.0.1:1/old", values: { key: "k", name: "n" } })
        expect(sender.dropRetries).not.toHaveBeenCalled()
    })

    it("clears the address without asking the guard", async () => {
        const { subject, record, address } = await build()

        await expect(subject.point("sample", { webhookUrl: "", values: {} }, SHOP)).resolves.toBeNull()

        expect(record.settings.webhookUrl).toBe("")
        expect(address.check).not.toHaveBeenCalled()
    })

    it("sends and probes through the services that do", async () => {
        const { subject } = await build()

        expect(subject.emit("sample", { type: "x", payload: 1 }, SHOP)).toBe("dlv_1")
        await expect(subject.probe("sample", { q: "1" }, SHOP)).resolves.toEqual({ status: 200, body: "yes" })
    })

    it("keeps the line of a call made inside a webhook answer", async () => {
        const { subject, log } = await build()

        const response = { status: 400, json: { ok: false }, note: "From an answer." }

        subject.recordCall("sample", { target: "/say", requestBody: '{"a":1}', response }, "second:part")

        expect(log.add).toHaveBeenCalledWith(
            expect.objectContaining({
                shop: "second",
                kind: "api",
                target: "/say",
                status: 400,
                requestBody: '{"a":1}',
                responseBody: '{"ok":false}',
                note: "From an answer.",
            }),
        )
    })
})
