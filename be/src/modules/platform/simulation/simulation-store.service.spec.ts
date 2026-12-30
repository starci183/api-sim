import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, FakeClock, mock } from "@starci/jest-preset"
import {
    SECRET_ACCOUNT,
    simulationOptionsBase,
    simulationVendor,
    storedDelivery,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { TIMER, type Timer } from "@modules/platform/retry"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationStoreService } from "./simulation-store.service"
import { StateFile, type StateRead } from "./state-file.adapter"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorSeedService } from "./vendor-seed.service"

const build = async (read: StateRead, dataDir: string | null = "/data", vendor = simulationVendor()) => {
    const timer = mock<Timer>()
    const logger = mock<Logger>()
    const file = mock<StateFile>()
    const registry = mock<VendorRegistryService>()
    const seed = mock<VendorSeedService>()
    timer.schedule.mockReturnValue(jest.fn())
    file.read.mockReturnValue(read)
    registry.all.mockReturnValue([vendor])
    registry.get.mockReturnValue(vendor)
    seed.fresh.mockImplementation((_vendor, _opening, kept) =>
        vendorRecord({ settings: kept?.settings ?? vendorRecord().settings }),
    )
    const moduleRef = await Test.createTestingModule({
        providers: [
            SimulationStoreService,
            { provide: SIMULATION_OPTIONS, useValue: builder<SimulationOptions>(simulationOptionsBase)({ dataDir }) },
            { provide: CLOCK, useValue: new FakeClock("2026-01-15T03:00:00.000Z") },
            { provide: TIMER, useValue: timer },
            { provide: LOGGER, useValue: logger },
            { provide: StateFile, useValue: file },
            { provide: VendorRegistryService, useValue: registry },
            { provide: VendorSeedService, useValue: seed },
        ],
    }).compile()
    return { store: moduleRef.get(SimulationStoreService), timer, logger, file, seed }
}

describe("SimulationStore", () => {
    it("starts from the seed, silently, when there is no file", async () => {
        const { store, logger } = await build({ kind: "missing" })

        expect(store.profiles()).toHaveLength(5)
        expect(store.vendor("sample")).toEqual(vendorRecord())
        expect(logger.warn).not.toHaveBeenCalled()
    })

    it.each<StateRead>([
        { kind: "corrupted", cause: new SyntaxError("broken") },
        { kind: "read", value: { version: 1, profiles: [] } },
    ])("starts from the seed with a warning for %j", async (read) => {
        const { store, logger } = await build(read)

        expect(store.profiles()).toHaveLength(5)
        expect(logger.warn).toHaveBeenCalledWith("platform.simulation.state.corrupted", { folder: "/data" })
    })

    it("fails the deliveries that were still waiting when it stopped", async () => {
        const record = vendorRecord({ deliveries: [storedDelivery({ state: "waiting", nextAttemptAt: "2026-01-01" })] })
        const value = { version: 1, profiles: [{ id: "p" }], vendors: { sample: record } }

        const { store } = await build({ kind: "read", value })

        expect(store.vendor("sample").deliveries[0]).toMatchObject({ state: "failed", nextAttemptAt: null })
    })

    it("gives a saved record the parts of the data an older release did not have", async () => {
        const record = vendorRecord()
        const value = { version: 1, profiles: [{ id: "p" }], vendors: { sample: record } }

        const { store, seed } = await build({ kind: "read", value })

        const opening = { shop: store.shop(), place: null, part: "", content: "sample" }
        expect(seed.complete.mock.calls).toEqual([[expect.anything(), opening, store.vendor("sample")]])
    })

    it("saves once after a pause, and at once on shutdown", async () => {
        const { store, timer, file } = await build({ kind: "missing" })

        store.touch()
        await store.onApplicationShutdown()

        expect(timer.schedule).toHaveBeenCalledTimes(1)
        expect(file.write).toHaveBeenCalledWith("/data", expect.stringContaining('"version":2'))
    })

    it("logs a write that fails instead of throwing", async () => {
        const { store, file, logger } = await build({ kind: "missing" })
        const failure = new Error("disk")
        file.write.mockRejectedValue(failure)

        await store.flush()

        expect(logger.error).toHaveBeenCalledWith("platform.simulation.state.unsaved", failure)
    })

    it("keeps nothing on disk without a folder", async () => {
        const { store, file } = await build({ kind: "missing" }, null)

        await store.flush()

        expect(file.read).not.toHaveBeenCalled()
        expect(file.write).not.toHaveBeenCalled()
    })

    it("returns to the sample data but keeps the app settings", async () => {
        const { store } = await build({ kind: "missing" })
        const settings = { webhookUrl: "http://127.0.0.1:1/h", values: {} }
        store.vendor("sample").settings = settings
        store.vendor("sample").sequences.order = 7
        store.profiles().pop()

        store.reset()

        expect(store.vendor("sample")).toMatchObject({ settings, sequences: {} })
        expect(store.profiles()).toHaveLength(5)
    })
})

describe("SimulationStore with the secret of an account", () => {
    const secrets = { "tiem-mau": { sample: { apiKeySecret: "typed-in-secret" } } }
    const vendor = simulationVendor({ account: SECRET_ACCOUNT })

    it("saves it once, apart from the shop and the vendor's data", async () => {
        const { store, file } = await build({ kind: "missing" }, "/data", vendor)
        store.settleAll()

        store.keepSecrets("tiem-mau", secrets["tiem-mau"])
        await store.onApplicationShutdown()

        const written = file.write.mock.calls[0]?.[1] ?? ""
        const part = `"secrets":${JSON.stringify(secrets)}`
        expect(written).toContain(part)
        expect(written.replace(part, "")).not.toContain("typed-in-secret")
    })

    it("has it again after a restart, for the vendor's own code", async () => {
        const first = await build({ kind: "missing" }, "/data", vendor)
        first.store.settleAll()
        const shops = first.store.shops()
        const value = { version: 2, profiles: [{ id: "p" }], shops, world: null, vendors: {}, secrets }

        const { store } = await build({ kind: "read", value }, "/data", vendor)

        expect(store.place("sample", "tiem-mau")?.fields.apiKeySecret).toBe("typed-in-secret")
        expect(store.shop().places.sample?.fields).not.toHaveProperty("apiKeySecret")
    })
})
