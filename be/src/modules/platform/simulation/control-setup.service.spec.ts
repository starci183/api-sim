import { SimulationErrorCode } from "./errors/simulation.error"
import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { withOneShop, simulationVendor, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { ControlSetupService } from "./control-setup.service"
import { ControlViewService } from "./control-view.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"

const invalid = { code: SimulationErrorCode.InputInvalid }

const build = async (expireTokens = () => true) => {
    const record = vendorRecord()
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const clock = mock<SimulatedClockService>()
    const address = mock<WebhookAddressService>()
    const log = mock<SimulationLogService>()
    registry.get.mockReturnValue(simulationVendor({ expireTokens }))
    registry.all.mockReturnValue([simulationVendor({ expireTokens })])
    store.vendor.mockReturnValue(record)
    clock.now.mockReturnValue(new Date("2026-01-01T00:00:00.000Z"))
    clock.offsetMs.mockReturnValue(5)
    address.check.mockResolvedValue({ ok: true, address: "127.0.0.1" })
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlSetupService,
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: SimulatedClockService, useValue: clock },
            { provide: WebhookAddressService, useValue: address },
            { provide: ControlViewService, useValue: mock<ControlViewService>() },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(ControlSetupService), record, registry, store, clock, address, log }
}

describe("ControlSetupService", () => {
    it("sets an accepted address and merges the settings", async () => {
        const { subject, record } = await build()

        await subject.app("sample", { webhookUrl: " http://127.0.0.1:3000/h ", values: { auth: "none" } })

        expect(record.settings).toEqual({
            webhookUrl: "http://127.0.0.1:3000/h",
            values: { apiKey: "key_example", auth: "none" },
        })
    })

    it("changes nothing when the address is refused", async () => {
        const { subject, record, address } = await build()
        address.check.mockResolvedValue({ ok: false, unresolvable: false, sentence: "Refused." })

        await expect(
            subject.app("sample", { webhookUrl: "http://10.0.0.1/", values: { auth: "none" } }),
        ).rejects.toMatchObject({ ...invalid, params: { message: "Refused." } })
        expect(record.settings.values.auth).toBe("key")
    })

    it("refuses a key another shop has, and changes nothing", async () => {
        const { subject, store, registry, record } = await build()
        const other = vendorRecord({ settings: { webhookUrl: "", values: { apiKey: "taken" } } })
        registry.get.mockReturnValue(
            simulationVendor({ settings: [{ key: "apiKey", kind: "secret", initial: "", identity: true }] }),
        )
        store.connections.mockReturnValue(["tiem-mau", "second"])
        store.vendor.mockImplementation((_vendor, connection) => (connection === "second" ? other : record))

        await expect(subject.app("sample", { values: { apiKey: "taken" } })).rejects.toMatchObject(invalid)

        expect(record.settings.values.apiKey).toBe("key_example")
        await expect(subject.app("sample", { values: { apiKey: "free" } })).resolves.not.toThrow()
    })

    it("counts the uses of a mode and keeps expired without a refresh", async () => {
        const { subject, record } = await build(() => false)

        await subject.mode("sample", { mode: "error", times: 2, errorKind: "after" })
        expect(record.mode).toEqual({ mode: "error", errorKind: "after", remaining: 2 })
        await subject.mode("sample", { mode: "expired", times: 1 })
        expect(record.mode).toEqual({ mode: "expired", errorKind: "before", remaining: null })
        await subject.mode("sample", { mode: "normal", times: 3 })
        expect(record.mode).toEqual({ mode: "normal", errorKind: "before", remaining: null })
    })

    it("goes straight back to normal when the app can refresh the tokens it just lost", async () => {
        const expire = jest.fn().mockReturnValue(true)
        const { subject, record } = await build(expire)

        await subject.mode("sample", { mode: "expired", times: 3 })

        expect(expire).toHaveBeenCalledWith(record.state)
        expect(record.mode).toEqual({ mode: "normal", errorKind: "before", remaining: null })
    })

    it("stays expired until changed when there is no refresh", async () => {
        const { subject, record } = await build(() => false)

        await subject.mode("sample", { mode: "expired" })

        expect(record.mode).toEqual({ mode: "expired", errorKind: "before", remaining: null })
    })
})

describe("ControlSetupService sample data and clock", () => {
    it("sets the retry speed", async () => {
        const { subject, record } = await build()

        await subject.retrySpeed("sample", "fast")

        expect(record.retrySpeed).toBe("fast")
    })

    it("resets one vendor without the clock, or everything with it", async () => {
        const { subject, store, clock, log } = await build()

        await subject.reset({ vendor: "sample" })
        expect(clock.reset).not.toHaveBeenCalled()
        await subject.reset()

        const one = { vendor: "sample", shop: "tiem-mau" }
        expect(store.reset.mock.calls).toEqual([[one], [{}]])
        expect(clock.drop.mock.calls).toEqual([["sample/tiem-mau"]])
        expect(clock.dropOthers.mock.calls).toEqual([[new Set()]])
        expect(log.clear.mock.calls).toEqual([[one], [{}]])
        expect(clock.reset).toHaveBeenCalledTimes(1)
    })

    it("writes the line of the reset after it dropped the log, so that line stays", async () => {
        const { subject, log } = await build()

        await subject.reset({ vendor: "sample" })

        expect(log.control).toHaveBeenCalledWith("sample", "POST", "/_sim/reset", { vendor: "sample" }, "tiem-mau")
        const cleared = log.clear.mock.invocationCallOrder[0] ?? Infinity
        expect(cleared).toBeLessThan(log.control.mock.invocationCallOrder[0] ?? 0)
    })

    it("moves or resets the clock, and refuses both or neither", async () => {
        const { subject, clock } = await build()

        await expect(subject.move({ forwardMs: 10 })).resolves.toEqual({ now: "2026-01-01T00:00:00.000Z", offsetMs: 5 })
        await subject.move({ reset: true })
        await expect(subject.move({})).rejects.toMatchObject(invalid)
        await expect(subject.move({ forwardMs: 1, reset: true })).rejects.toMatchObject(invalid)
        await expect(subject.time()).resolves.toMatchObject({ offsetMs: 5 })
        expect(clock.forward).toHaveBeenCalledWith(10)
        expect(clock.reset).toHaveBeenCalledTimes(1)
    })
})
