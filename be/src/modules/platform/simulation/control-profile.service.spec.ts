import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { withOneShop } from "@tests/fixtures/builders/simulation.builder"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import { ControlProfileService } from "./control-profile.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { SimulationStoreService } from "./simulation-store.service"

const build = async (count = 2) => {
    const profiles: Array<SimulationProfile> = Array.from({ length: count }, (_, index) => ({
        id: `p${index}`,
        name: `N${index}`,
        email: `n${index}@example.test`,
        phone: "84900000001",
        color: "teal",
    }))
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const hex = mock<RandomHexService>()
    const activity = mock<SimActivityService>()
    store.profiles.mockReturnValue(profiles)
    hex.of.mockReturnValue("abc")
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlProfileService,
            { provide: SimulationStoreService, useValue: store },
            { provide: RandomHexService, useValue: hex },
            { provide: SIM_ACTIVITY, useValue: activity },
        ],
    }).compile()
    return { subject: moduleRef.get(ControlProfileService), profiles, store, activity }
}

describe("ControlProfileService", () => {
    it("adds, changes and removes, saving each time", async () => {
        const { subject, profiles, store, activity } = await build()

        await expect(subject.create({ name: "New" })).resolves.toMatchObject({ id: "p-abc", name: "New" })
        await expect(subject.update("p0", { name: "Changed" })).resolves.toMatchObject({ name: "Changed" })
        await expect(subject.remove("p1")).resolves.toEqual({ status: "ok" })

        expect(profiles.map((profile) => profile.name)).toEqual(["Changed", "New"])
        expect(store.touch).toHaveBeenCalledTimes(3)
        const told = { type: "shops", vendor: "", shop: "" }
        expect(activity.publish.mock.calls).toEqual([[told], [told], [told]])
        await expect(subject.list()).resolves.toBe(profiles)
    })

    it("refuses an unknown id and the removal of the last profile", async () => {
        const { subject } = await build(1)

        await expect(subject.update("no", {})).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
        await expect(subject.remove("no")).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
        await expect(subject.remove("p0")).rejects.toMatchObject({ code: SimulationErrorCode.InputInvalid })
    })
})
