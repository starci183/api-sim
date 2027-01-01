import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import {
    OPERATOR,
    simulationOptions,
    simulationVendor,
    vendorRecord,
    withOneShop,
} from "@tests/fixtures/builders/simulation.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { ControlAccessService } from "./control-access.service"
import { ControlWorldService } from "./control-world.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { ShopPicturesService } from "./shop-picture.service"
import { SAMPLE_SHOP } from "./shop.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"

const build = async () => {
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    const pictures = mock<ShopPicturesService>()
    const clock = mock<SimulatedClockService>()
    const log = mock<SimulationLogService>()
    withOneShop(store)
    registry.all.mockReturnValue([simulationVendor()])
    store.vendor.mockReturnValue(vendorRecord())
    store.profiles.mockReturnValue([])
    store.world.mockReturnValue(null)
    clock.realNow.mockReturnValue(new Date("2026-01-15T03:00:00.000Z"))
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlWorldService,
            ControlAccessService,
            { provide: SIMULATION_OPTIONS, useValue: simulationOptions({}) },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: ShopPicturesService, useValue: pictures },
            { provide: SimulatedClockService, useValue: clock },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(ControlWorldService), store, pictures, clock, log }
}

describe("ControlWorldService", () => {
    it("keeps the pictures first, then drops queued work and the log and puts the world in place", async () => {
        const { subject, store, pictures, clock, log } = await build()

        await subject.load(twoShops())

        const order = [pictures.keep, clock.dropOthers, store.replace, log.clear, log.control, pictures.prune]
        const calls = order.map((double) => double.mock.invocationCallOrder[0] ?? 0)
        expect(calls).toEqual(calls.toSorted((one, two) => one - two))
        expect(pictures.keep).toHaveBeenCalledTimes(2)
        expect(clock.reset).toHaveBeenCalledTimes(1)
    })

    it("only checks when it is asked to", async () => {
        const { subject, store, pictures } = await build()

        await expect(subject.load(twoShops(), true)).resolves.toMatchObject({ ok: true, transactions: 3 })
        await expect(subject.load({}, true)).resolves.toMatchObject({ ok: false })
        expect(store.replace).not.toHaveBeenCalled()
        expect(pictures.keep).not.toHaveBeenCalled()
    })

    it("refuses a wrong file before it touches anything", async () => {
        const { subject, store, pictures, clock, log } = await build()

        await expect(subject.load({ ...twoShops(), shops: [] })).rejects.toMatchObject({
            code: SimulationErrorCode.InputInvalid,
        })
        for (const double of [store.replace, pictures.keep, clock.dropOthers, log.clear])
            expect(double).not.toHaveBeenCalled()
    })

    it("returns to the built-in shop and people", async () => {
        const { subject, store } = await build()

        await expect(subject.sample()).resolves.toEqual({ status: "ok" })
        expect(store.replace.mock.calls[0]?.[0]).toMatchObject({ shops: [SAMPLE_SHOP], world: null })
    })

    it("writes keys into a file only when they are asked for", async () => {
        const { subject } = await build()

        expect(JSON.stringify(await subject.file(OPERATOR))).not.toContain("key_example")
        expect(JSON.stringify(await subject.file(OPERATOR, true))).toContain("key_example")
    })
})
