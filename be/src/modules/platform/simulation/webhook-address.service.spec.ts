import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import { simulationOptionsBase } from "@tests/fixtures/builders/simulation.builder"
import { RAW_SENDER, type RawSender } from "@modules/platform/http"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"

const build = async (addresses: Array<string>, webhookHosts: Array<string> = []) => {
    const sender = mock<RawSender>()
    const registry = mock<VendorRegistryService>()
    sender.resolve.mockResolvedValue(addresses)
    registry.realHosts.mockReturnValue(["graph.vendor.example.com"])
    const moduleRef = await Test.createTestingModule({
        providers: [
            WebhookAddressService,
            {
                provide: SIMULATION_OPTIONS,
                useValue: builder<SimulationOptions>(simulationOptionsBase)({ webhookHosts }),
            },
            { provide: RAW_SENDER, useValue: sender },
            { provide: VendorRegistryService, useValue: registry },
        ],
    }).compile()
    return { guard: moduleRef.get(WebhookAddressService), sender }
}

describe("WebhookAddress", () => {
    it("answers the resolved address of this machine", async () => {
        const { guard } = await build(["127.0.0.1"])

        await expect(guard.check("http://localhost:3000/h")).resolves.toEqual({ ok: true, address: "127.0.0.1" })
    })

    it("never resolves or accepts a real vendor host, even when listed", async () => {
        const { guard, sender } = await build(["127.0.0.1"], ["graph.vendor.example.com"])

        await expect(guard.check("https://graph.vendor.example.com/h")).resolves.toMatchObject({ ok: false })
        expect(sender.resolve).not.toHaveBeenCalled()
    })

    it("refuses a friendly name that resolves off this machine unless its host is listed", async () => {
        const { guard } = await build(["203.0.113.7"])
        const { guard: listing } = await build(["203.0.113.7"], ["app.test"])

        await expect(guard.check("http://app.test/h")).resolves.toMatchObject({ ok: false, unresolvable: false })
        await expect(listing.check("http://app.test/h")).resolves.toEqual({ ok: true, address: "203.0.113.7" })
    })

    it("says when a host has no address", async () => {
        const { guard, sender } = await build([])
        sender.resolve.mockRejectedValue(new Error("ENOTFOUND"))

        await expect(guard.check("http://nowhere.invalid/h")).resolves.toMatchObject({ ok: false, unresolvable: true })
    })
})
