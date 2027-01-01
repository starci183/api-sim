import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { AN, BINH, KEY_OF_AN, simulationOptions } from "@tests/fixtures/builders/simulation.builder"
import type { SimulationShop } from "@modules/platform/simulation-vendor"
import { ControlAccessService } from "./control-access.service"
import { SAMPLE_SHOP } from "./shop.policy"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOperators } from "./simulation.options"
import { SimulationStoreService } from "./simulation-store.service"

const OF_AN: SimulationShop = { ...SAMPLE_SHOP, id: "of-an", ownerId: AN.id }
const OF_KEY: SimulationShop = { ...SAMPLE_SHOP, id: "of-key", ownerId: AN.id, madeByKey: "key-1" }

const build = async (operators: SimulationOperators) => {
    const store = mock<SimulationStoreService>()
    store.shops.mockReturnValue([SAMPLE_SHOP, OF_AN, OF_KEY])
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlAccessService,
            { provide: SIMULATION_OPTIONS, useValue: simulationOptions({ operators }) },
            { provide: SimulationStoreService, useValue: store },
        ],
    }).compile()
    return moduleRef.get(ControlAccessService)
}

describe("ControlAccessService", () => {
    it("opens to a person their own shops, to a key those it made, and to neither the built-in one", async () => {
        const access = await build([])
        const opened = (caller: typeof AN): Array<string> =>
            [SAMPLE_SHOP.id, OF_AN.id, OF_KEY.id, "none"].filter((id) => access.isOpenTo(id, caller))

        expect(opened(AN)).toEqual(["of-an", "of-key"])
        expect(opened(BINH)).toEqual([])
        expect(opened(KEY_OF_AN)).toEqual(["of-key"])
    })

    it("opens every shop to an operator, who holds only what belongs to nobody, and nothing more to their key", async () => {
        const access = await build([BINH.id])

        expect(access.isOpenTo(OF_AN.id, BINH)).toBe(true)
        expect([SAMPLE_SHOP, OF_AN].filter((shop) => access.isHeldBy(shop, BINH))).toEqual([SAMPLE_SHOP])
        expect(access.isOpenTo(OF_AN.id, { ...BINH, accessKeyId: "key-2" })).toBe(false)
        expect(access.ownerMark(BINH)).toEqual({})
        expect(access.ownerMark(AN)).toEqual({ ownerId: "an" })
    })

    it("shares everything where everyone is an operator, but for the keys", async () => {
        const access = await build("everyone")

        expect([SAMPLE_SHOP, OF_AN].every((shop) => access.isHeldBy(shop, BINH))).toBe(true)
        expect(access.ownerMark(AN)).toEqual({})
        expect(access.isOpenTo(SAMPLE_SHOP.id, KEY_OF_AN)).toBe(false)
        await expect(access.viewer(AN)).resolves.toEqual({ id: "an", isOperator: true, isShared: true })
    })
})
