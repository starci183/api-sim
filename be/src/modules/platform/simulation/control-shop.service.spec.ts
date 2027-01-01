import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import {
    AN,
    BINH,
    KEY_OF_AN,
    OPERATOR,
    simulationOptions,
    simulationVendor,
    withOneShop,
} from "@tests/fixtures/builders/simulation.builder"
import { pngUrl } from "@tests/fixtures/builders/world.builder"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import { ControlAccessService } from "./control-access.service"
import { ControlShopService } from "./control-shop.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import type { SimulationShop } from "@modules/platform/simulation-vendor"
import { ShopPicturesService } from "./shop-picture.service"
import { SAMPLE_SHOP } from "./shop.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOperators } from "./simulation.options"
import { SimulationLogService } from "./simulation-log.service"
import type { StoredDelivery } from "./simulation-runtime.contracts"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"

const build = async (shops: Array<SimulationShop> = [SAMPLE_SHOP], operators: SimulationOperators = "everyone") => {
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    const pictures = mock<ShopPicturesService>()
    const clock = mock<SimulatedClockService>()
    const log = mock<SimulationLogService>()
    const hex = mock<RandomHexService>()
    const activity = mock<SimActivityService>()
    withOneShop(store)
    registry.all.mockReturnValue([simulationVendor({ account: { shows: ["logo", "cover"], fields: [] } })])
    store.shops.mockReturnValue(shops)
    store.shop.mockReturnValue(shops[0] ?? SAMPLE_SHOP)
    pictures.keep.mockResolvedValue("kept-1")
    hex.of.mockReturnValue("abc123")
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlShopService,
            { provide: SIM_ACTIVITY, useValue: activity },
            ControlAccessService,
            { provide: SIMULATION_OPTIONS, useValue: simulationOptions({ operators }) },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: ShopPicturesService, useValue: pictures },
            { provide: SimulatedClockService, useValue: clock },
            { provide: SimulationLogService, useValue: log },
            { provide: RandomHexService, useValue: hex },
        ],
    }).compile()
    return { subject: moduleRef.get(ControlShopService), shops, store, pictures, clock, log, activity }
}

describe("ControlShopService", () => {
    it("adds a shop, opens its connections and writes one line without a picture in it", async () => {
        const { subject, shops, store, log } = await build()

        const made = await subject.create({ name: "Second", places: { sample: { logo: pngUrl() } } }, OPERATOR)

        expect(made).toMatchObject({ id: "s-abc123", places: { sample: { logo: "kept-1" } } })
        expect(shops).toMatchObject([SAMPLE_SHOP, { id: "s-abc123" }])
        expect(store.settleAll).toHaveBeenCalledTimes(1)
        const said = { id: "s-abc123", name: "Second" }
        expect(log.control.mock.calls).toEqual([["", "POST", "/_sim/shops", said, "s-abc123"]])
    })

    it("holds ten shops at most", async () => {
        const { subject } = await build(Array.from({ length: 10 }, () => SAMPLE_SHOP))

        await expect(subject.create({ name: "More" }, OPERATOR)).rejects.toMatchObject({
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
    const made: SimulationShop = { ...SAMPLE_SHOP, id: "s-mine", ownerId: AN.id, madeByKey: "key-1" }

    it("means the first shop the key made, and none when it made none", async () => {
        const { subject } = await build([SAMPLE_SHOP, made], [])

        expect(subject.firstOf(KEY_OF_AN)).toBe("s-mine")
        expect(() => subject.firstOf({ id: AN.id, accessKeyId: "key-2" })).toThrow(SimulationErrorCode.NotFound)
    })

    it.each([
        ["a delivery of another's shop", SAMPLE_SHOP.id],
        ["no delivery at all", undefined],
    ])("does not find %s", async (_case, connection) => {
        const { subject, store } = await build([SAMPLE_SHOP, made], [])
        const record = mock<ReturnType<SimulationStoreService["vendor"]>>({
            deliveries: connection ? [mock<StoredDelivery>({ id: "dlv_1", connection })] : [],
        })
        store.connections.mockReturnValue(["one"])
        store.vendor.mockReturnValue(record)

        expect(() => subject.requireDelivery("dlv_1", KEY_OF_AN)).toThrow(SimulationErrorCode.NotFound)
    })
})

describe("ControlShopService, where each person has their own shops", () => {
    it("starts a person off with one shop of sample data, once", async () => {
        const { subject, shops } = await build([SAMPLE_SHOP], [])

        const [first] = await Promise.all([subject.list(AN), subject.list(AN)])

        expect(first).toMatchObject([{ id: "s-abc123", ownerId: "an", isSample: true }])
        expect(shops.map(({ ownerId }) => ownerId)).toEqual([undefined, "an"])
    })

    it("makes nothing for an operator or a key that looks", async () => {
        const { subject, shops } = await build([SAMPLE_SHOP], ["binh"])

        await expect(subject.list(BINH)).resolves.toMatchObject([{ id: SAMPLE_SHOP.id }])
        await expect(subject.list(KEY_OF_AN)).resolves.toEqual([])
        expect(shops).toHaveLength(1)
    })

    it("lists a person the shops of their own and of their keys, and finds no other", async () => {
        const one = { ...SAMPLE_SHOP, id: "one", ownerId: AN.id }
        const two = { ...SAMPLE_SHOP, id: "two", ownerId: BINH.id, madeByKey: "key-2" }
        const { subject } = await build([SAMPLE_SHOP, one, two], [])

        await expect(subject.list(AN)).resolves.toMatchObject([{ id: "one" }])
        await expect(subject.list(BINH)).resolves.toMatchObject([{ id: "two" }])
        await expect(subject.list(AN, "two")).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
        await expect(subject.list(AN, SAMPLE_SHOP.id)).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
    })

    it("tells who looks at another shop of the same account of a new one", async () => {
        const one = { ...SAMPLE_SHOP, id: "one", ownerId: AN.id }
        const { subject, activity } = await build([SAMPLE_SHOP, one, { ...one, id: "two", ownerId: BINH.id }], [])

        await subject.create({ name: "New" }, KEY_OF_AN)

        expect(activity.publish.mock.calls.map(([frame]) => frame.shop)).toEqual(["one", "s-abc123"])
    })

    it("holds six shops of one person, those of their keys among them, and room for the next person", async () => {
        const held = Array.from({ length: 6 }, (_, index) => ({ ...SAMPLE_SHOP, id: `s${index}`, ownerId: AN.id }))
        const { subject } = await build([SAMPLE_SHOP, ...held, ...held.map((shop) => ({ ...shop, ownerId: "x" }))], [])

        await expect(subject.create({ name: "More" }, KEY_OF_AN)).rejects.toMatchObject({
            code: SimulationErrorCode.InputInvalid,
        })
        await expect(subject.create({ name: "First" }, BINH)).resolves.toMatchObject({ ownerId: "binh" })
    })
})
