import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { AN, BINH, OPERATOR, simulationOptions, withOneShop } from "@tests/fixtures/builders/simulation.builder"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import { ControlAccessService } from "./control-access.service"
import { ControlProfileService } from "./control-profile.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { SAMPLE_SHOP } from "./shop.policy"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOperators } from "./simulation.options"
import { SimulationStoreService } from "./simulation-store.service"

const build = async (count = 2, operators: SimulationOperators = "everyone") => {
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
            ControlAccessService,
            { provide: SIMULATION_OPTIONS, useValue: simulationOptions({ operators }) },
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

        await expect(subject.create({ name: "New" }, OPERATOR)).resolves.toMatchObject({ id: "p-abc", name: "New" })
        await expect(subject.update("p0", { name: "Changed" }, OPERATOR)).resolves.toMatchObject({ name: "Changed" })
        await expect(subject.remove("p1", OPERATOR)).resolves.toEqual({ status: "ok" })

        expect(profiles.map((profile) => profile.name)).toEqual(["Changed", "New"])
        expect(store.touch).toHaveBeenCalledTimes(3)
        const told = { type: "shops", vendor: "", shop: "" }
        expect(activity.publish.mock.calls).toEqual([[told], [told], [told]])
        await expect(subject.list(OPERATOR)).resolves.toEqual(profiles)
    })

    it("refuses an unknown id and the removal of the last profile", async () => {
        const { subject } = await build(1)

        await expect(subject.update("no", {}, OPERATOR)).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
        await expect(subject.remove("no", OPERATOR)).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
        await expect(subject.remove("p0", OPERATOR)).rejects.toMatchObject({ code: SimulationErrorCode.InputInvalid })
    })
})

describe("ControlProfileService, where each person has their own shops", () => {
    it("shows the people a person added to that person alone, and tells only who looks at their shops", async () => {
        const { subject, store, activity } = await build(2, [])
        store.shops.mockReturnValue([
            { ...SAMPLE_SHOP, id: "of-an", ownerId: AN.id },
            { ...SAMPLE_SHOP, id: "of-binh", ownerId: BINH.id },
        ])

        const added = await subject.create({ name: "New" }, AN)

        expect(activity.publish.mock.calls).toEqual([[{ type: "shops", vendor: "", shop: "of-an" }]])
        await expect(subject.list(AN)).resolves.toHaveLength(3)
        await expect(subject.list(BINH)).resolves.toHaveLength(2)
        await expect(subject.update(added.id, { name: "Mine" }, AN)).resolves.toMatchObject({ name: "Mine" })
        await expect(subject.update(added.id, {}, BINH)).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
        await expect(subject.remove(added.id, BINH)).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
    })

    it("leaves everybody's people to the operators", async () => {
        const { subject } = await build(2, [BINH.id])

        await expect(subject.update("p0", { name: "Other" }, AN)).rejects.toMatchObject({
            code: SimulationErrorCode.Forbidden,
        })
        await expect(subject.update("p0", { name: "Other" }, BINH)).resolves.toMatchObject({ name: "Other" })
    })

    it("holds twenty people of one person", async () => {
        const { subject, profiles } = await build(1, [])
        const [first] = profiles
        if (first) profiles.push(...Array.from({ length: 20 }, () => ({ ...first, ownerId: AN.id })))

        await expect(subject.create({ name: "More" }, AN)).rejects.toMatchObject({
            code: SimulationErrorCode.InputInvalid,
        })
        await expect(subject.create({ name: "First" }, BINH)).resolves.toMatchObject({ ownerId: "binh" })
    })
})
