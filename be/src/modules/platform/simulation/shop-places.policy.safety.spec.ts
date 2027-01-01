import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { OPERATOR, SAMPLE_ACCOUNT, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { pngUrl, twoShops } from "@tests/fixtures/builders/world.builder"
import { ControlSetupService } from "./control-setup.service"
import { ControlShopService } from "./control-shop.service"
import { ControlWorldService } from "./control-world.service"
import { SAMPLE_SHOP } from "./shop.policy"
import { SimulationErrorCode } from "./errors/simulation.error"

/** A vendor that declares the account of a shop, on a running engine: its calls, its data and its file know one shop each. */

const SUBJECT: unique symbol = Symbol("simulation.shop-places.safety")

const PICTURE_ID: unknown = expect.stringMatching(/^[0-9a-f]{32}$/)
const PICTURE_IN_FILE: unknown = expect.stringMatching(/^[a-z0-9-]+$/)
const SENTENCE: unknown = expect.stringMatching(/^[A-Z].+\.$/)

const invalid = { code: SimulationErrorCode.InputInvalid }

/** A vendor whose calls name the property, whose data shows the account, and whose app registers its webhooks by a call. */
const served: SimulationVendor = simulationVendor({
    account: SAMPLE_ACCOUNT,
    seed: (_now, { place }) => ({ openedAs: place?.name, shown: "" }),
    dress: (state, _shop, place) => {
        if (isRecord(state)) Object.assign(state, { shown: place?.name })
    },
    owns: ({ query }, { place }) => query.get("property") === place?.fields.propertyId,
    routes: [
        {
            method: "GET",
            pattern: "/property",
            access: "open",
            handle: (_request, { place }) => ({ status: 200, json: { name: place?.name, address: place?.address } }),
        },
        {
            method: "POST",
            pattern: "/hooks",
            access: "open",
            handle: async ({ query }, context) => {
                const refusal = await context.checkWebhookUrl(query.get("address") ?? "")
                return refusal === null ? { status: 201 } : { status: 422, json: { errors: { address: [refusal] } } }
            },
        },
    ],
})

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => served }, ...simulationProviders(served)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<SimulationVendor>(SUBJECT))
    const shops = moduleRef.get(ControlShopService)
    const second = await sim.openShop({ name: "Second" })
    const account = { name: "Second Hotel", logo: pngUrl(), fields: new Map([["propertyId", "222222"]]) }
    await shops.update(second.shop, { places: new Map([["sample", account]]) })
    return {
        sim,
        second,
        shops,
        setup: moduleRef.get(ControlSetupService),
        worlds: moduleRef.get(ControlWorldService),
    }
}

afterEach(stopSimulations)

describe("a vendor that keeps an account of each shop", () => {
    it("answers a call as the shop the call names, and one that names none as nobody's", async () => {
        const { sim, second } = await build()
        const as = (property: string) => sim.call("GET", "/property", { query: { property } })

        const answers = await Promise.all([as("100001"), as("222222"), as("999999")])

        expect(answers.map(({ json }) => json)).toEqual([
            { name: SAMPLE_SHOP.name, address: "1 Sample Street" },
            { name: "Second Hotel", address: "" },
            expect.not.objectContaining({ name: "Second Hotel" }),
        ])
        expect(second.state).toMatchObject({ openedAs: "Second", shown: "Second Hotel" })
        expect(JSON.stringify(sim.state)).not.toContain("Second")
        await sim.close()
    })

    it("refuses the number of another shop and changes nothing", async () => {
        const { sim, second, shops } = await build()
        const taken = { places: { sample: { name: "Other", fields: { propertyId: "100001" } } } }

        await expect(shops.update(second.shop, taken)).rejects.toMatchObject(invalid)

        await expect(shops.list(OPERATOR, second.shop)).resolves.toMatchObject([
            { places: { sample: { name: "Second Hotel" } } },
        ])
        await sim.close()
    })

    it("stays as it was set up after a reset", async () => {
        const { sim, second, shops, setup } = await build()
        const [before] = await shops.list(OPERATOR, second.shop)

        await setup.reset({ shop: second.shop })
        await setup.reset()

        await expect(shops.list(OPERATOR, second.shop)).resolves.toEqual([before])
        expect(second.state).toMatchObject({ openedAs: "Second Hotel" })
        await sim.close()
    })

    it("refuses an address the app may not register, at once and in the vendor's own form", async () => {
        const { sim } = await build()
        const register = (address: string) => sim.call("POST", "/hooks", { query: { property: "100001", address } })

        const [real, elsewhere, own] = await Promise.all([
            register("https://api.vendor.example.com/hook"),
            register("http://10.1.2.3/hook"),
            register("http://127.0.0.1:3000/hook"),
        ])

        expect([real.status, elsewhere.status, own.status]).toEqual([422, 422, 201])
        expect(real.json).toEqual({ errors: { address: [SENTENCE] } })
        expect(sim.received).toEqual([])
        await sim.close()
    })
})

describe("the accounts at vendors and a world file", () => {
    it("come back from a download as they were, pictures too", async () => {
        const { sim, second, shops, worlds } = await build()
        const file = await worlds.file(OPERATOR)

        await worlds.sample()
        await worlds.load(file)

        const [told] = file.shops.filter(({ id }) => id === second.shop)
        expect(told?.places).toEqual({
            sample: { name: "Second Hotel", logo: PICTURE_IN_FILE, fields: { propertyId: "222222" } },
        })
        const [loaded] = await shops.list(OPERATOR, second.shop)
        expect(loaded?.places.sample).toMatchObject({ name: "Second Hotel", fields: { propertyId: "222222" } })
        await expect(shops.picture(loaded?.places.sample?.logo ?? "")).resolves.toMatchObject({ type: "image/png" })
        await sim.close()
    })

    it("take the shop's own words where the file gives none for the vendor, as far as the vendor shows them", async () => {
        const { sim, shops, worlds } = await build()

        await worlds.load(twoShops())

        const [first] = await shops.list(OPERATOR, "tiem-mau")
        expect(first?.places.sample).toMatchObject({
            name: "Tiem Mau",
            logo: PICTURE_ID,
            followers: 0,
            fields: { propertyId: "100001" },
        })
        await sim.close()
    })

    it("are refused whole with the place of every mistake", async () => {
        const { sim, second, shops, worlds } = await build()
        const file = twoShops()
        const [first, other] = file.shops
        const places = {
            nobody: { name: "X" },
            sample: { followers: 3, logo: "none", fields: { propertyId: "12", other: "1", code: "fine" } },
        }
        const wrong = { ...file, shops: [{ ...first, places }, other] }
        const shared = { sample: { fields: { propertyId: "100001" } } }
        const mixed = { ...file, shops: [first, { ...other, places: shared }] }

        const [said, double] = await Promise.all([worlds.check(wrong), worlds.check(mixed)])

        expect(said.problems.map(({ at, code }) => [at, code]).toSorted()).toEqual([
            ["shops[0].places.nobody", "place"],
            ["shops[0].places.sample.fields.other", "unknown"],
            ["shops[0].places.sample.fields.propertyId", "form"],
            ["shops[0].places.sample.followers", "unknown"],
            ["shops[0].places.sample.logo", "no-picture"],
        ])
        expect(double.problems).toMatchObject([{ at: "shops[1].places.sample.fields.propertyId", code: "double" }])
        await expect(worlds.load(wrong)).rejects.toMatchObject(invalid)
        await expect(shops.list(OPERATOR, second.shop)).resolves.toHaveLength(1)
        await sim.close()
    })
})
