import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { simulationVendor, withOneShop } from "@tests/fixtures/builders/simulation.builder"
import { pngUrl } from "@tests/fixtures/builders/world.builder"
import { ControlShopService } from "./control-shop.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import type { SimulationShop } from "@modules/platform/simulation-vendor"
import { ShopPicturesService } from "./shop-picture.service"
import { SAMPLE_SHOP } from "./shop.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import { SimulationLogService } from "./simulation-log.service"
import type { StoredDelivery } from "./simulation-runtime.contracts"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"

const build = async (shops: Array<SimulationShop> = [SAMPLE_SHOP]) => {
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    const pictures = mock<ShopPicturesService>()
    const clock = mock<SimulatedClockService>()
    const log = mock<SimulationLogService>()
    const hex = mock<RandomHexService>()
    withOneShop(store)
    registry.all.mockReturnValue([simulationVendor({ account: { shows: ["logo", "cover"], fields: [] } })])
    store.shops.mockReturnValue(shops)
    store.shop.mockReturnValue(shops[0] ?? SAMPLE_SHOP)
    pictures.keep.mockResolvedValue("kept-1")
    hex.of.mockReturnValue("abc123")
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlShopService,
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: ShopPicturesService, useValue: pictures },
            { provide: SimulatedClockService, useValue: clock },
            { provide: SimulationLogService, useValue: log },
            { provide: RandomHexService, useValue: hex },
        ],
    }).compile()
    return { subject: moduleRef.get(ControlShopService), shops, store, pictures, clock, log }
}

describe("ControlShopService", () => {
    it("adds a shop, opens its connections and writes one line without a picture in it", async () => {
        const { subject, shops, store, log } = await build()

        const made = await subject.create({ name: "Second", places: { sample: { logo: pngUrl() } } })

        expect(made).toMatchObject({ id: "s-abc123", places: { sample: { logo: "kept-1" } } })
        expect(shops).toMatchObject([SAMPLE_SHOP, { id: "s-abc123" }])
        expect(store.settleAll).toHaveBeenCalledTimes(1)
        const said = { id: "s-abc123", name: "Second" }
        expect(log.control.mock.calls).toEqual([["", "POST", "/_sim/shops", said, "s-abc123"]])
    })

    it("holds ten shops at most", async () => {
        const { subject } = await build(Array.from({ length: 10 }, () => SAMPLE_SHOP))

        await expect(subject.create({ name: "More" })).rejects.toMatchObject({
            code: SimulationErrorCode.InputInvalid,
        })
    })

    it("keeps no picture when one of two is refused", async () => {
        const { subject, pictures } = await build()

        await expect(
            subject.update("tiem-mau", {
                places: { sample: { logo: pngUrl(), cover: "data:text/html;base64,AAAA" } },
            }),
        ).rejects.toMatchObject({ code: SimulationErrorCode.InputInvalid })
        expect(pictures.keep).not.toHaveBeenCalled()
    })

    it("drops the queued work of a shop it removes, and then the pictures nobody names", async () => {
        const second = { ...SAMPLE_SHOP, id: "second" }
        const { subject, shops, store, clock, pictures } = await build([second, SAMPLE_SHOP])
        store.connections.mockReturnValue(["second", "second:9", "tiem-mau"])

        await subject.remove("second")

        expect(clock.drop.mock.calls).toEqual([["sample/second"], ["sample/second:9"]])
        expect(shops).toEqual([SAMPLE_SHOP])
        expect(pictures.prune).toHaveBeenCalledTimes(1)
    })
})

describe("ControlShopService, what an access key asks", () => {
    const made: SimulationShop = { ...SAMPLE_SHOP, id: "s-mine", madeByKey: "key-1" }

    it("means the first shop the key made, and none when it made none", async () => {
        const { subject } = await build([SAMPLE_SHOP, made])

        expect(subject.firstOf("key-1")).toBe("s-mine")
        expect(() => subject.firstOf("key-2")).toThrow(SimulationErrorCode.NotFound)
    })

    it("does not find a shop another made", async () => {
        const { subject } = await build([SAMPLE_SHOP, made])

        expect(() => subject.requireMadeBy("s-mine", "key-1")).not.toThrow()
        expect(() => subject.requireMadeBy(SAMPLE_SHOP.id, "key-1")).toThrow(SimulationErrorCode.NotFound)
    })

    it.each([
        ["a delivery of another's shop", SAMPLE_SHOP.id],
        ["no delivery at all", undefined],
    ])("does not find %s", async (_case, connection) => {
        const { subject, store } = await build([SAMPLE_SHOP, made])
        const record = mock<ReturnType<SimulationStoreService["vendor"]>>({
            deliveries: connection ? [mock<StoredDelivery>({ id: "dlv_1", connection })] : [],
        })
        store.connections.mockReturnValue(["one"])
        store.vendor.mockReturnValue(record)

        expect(() => subject.requireDelivery("dlv_1", "key-1")).toThrow(SimulationErrorCode.NotFound)
    })
})
