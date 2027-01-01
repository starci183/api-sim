import { Test } from "@nestjs/testing"
import { simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { AN, BINH, OPERATOR, simulationOptions, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { pngUrl } from "@tests/fixtures/builders/world.builder"
import { ControlProfileService } from "./control-profile.service"
import { ControlSetupService } from "./control-setup.service"
import { ControlShopService } from "./control-shop.service"
import { ControlViewService } from "./control-view.service"
import { ControlWorldService } from "./control-world.service"
import { SimulationErrorCode } from "./errors/simulation.error"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SHOPS_OF_ALL_MAX } from "./shop.policy"
import { SimulationLogService } from "./simulation-log.service"
import type { SimulationOperators } from "./simulation.options"

/** Shops on a running engine: each has its own connection, and no change of one reaches another. */

const SUBJECT: unique symbol = Symbol("simulation.shop.safety")

const invalid = { code: SimulationErrorCode.InputInvalid }
const missing = { code: SimulationErrorCode.NotFound }

/** What both vendors show of a shop, and what the built-in one shows at first. */
const ACCOUNT: NonNullable<SimulationVendor["account"]> = {
    shows: ["logo", "greeting", "phone", "followers", "verified"],
    fields: [],
    sample: { verified: true },
}

const build = async (operators: SimulationOperators = "everyone") => {
    const served = simulationVendor({ account: ACCOUNT })
    const vendors = [served, simulationVendor({ id: "other", title: "Other", portOffset: 1, account: ACCOUNT })]
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => served },
            ...simulationProviders(served, { vendors }),
            { provide: SIMULATION_OPTIONS, useValue: simulationOptions({ vendors, operators }) },
        ],
    }).compile()
    return {
        people: moduleRef.get(ControlProfileService),
        worlds: moduleRef.get(ControlWorldService),
        log: moduleRef.get(SimulationLogService),
        shops: moduleRef.get(ControlShopService),
        setup: moduleRef.get(ControlSetupService),
        view: moduleRef.get(ControlViewService),
    }
}

describe("the shops", () => {
    it("starts with the built-in shop", async () => {
        const { shops } = await build()

        await expect(shops.list(OPERATOR)).resolves.toMatchObject([
            { id: "tiem-mau", places: { sample: { verified: true } } },
        ])
    })

    it("adds a shop with keys of its own and nothing in it", async () => {
        const { shops, view } = await build()

        const shop = await shops.create({ name: "Second", places: { sample: { greeting: "Hello" } } }, OPERATOR)

        expect(shop.places.sample).toMatchObject({ name: "Second", greeting: "Hello", verified: false })
        expect(shop.places.other).toMatchObject({ name: "Second", greeting: "" })
        const [first, second] = await Promise.all([view.vendor("sample"), view.vendor("sample", { shop: shop.id })])
        expect(second.shop).toBe(shop.id)
        expect(second.settings.values.apiKey).not.toBe(first.settings.values.apiKey)
    })

    it("changes one vendor's account and no other", async () => {
        const { shops } = await build()
        const [before] = await shops.list(OPERATOR)

        const after = await shops.update("tiem-mau", { places: { other: { name: "Page name", followers: 9 } } })

        expect(after.places.other).toEqual({ ...before?.places.other, name: "Page name", followers: 9 })
        expect(after.places.sample).toEqual(before?.places.sample)
        expect(after.name).toBe(before?.name)
    })

    it("tells of one shop alone when it is asked for that one, and refuses an unknown one", async () => {
        const { shops } = await build()
        const second = await shops.create({ name: "Second" }, OPERATOR)

        await expect(shops.list(OPERATOR, second.id)).resolves.toEqual([second])
        await expect(shops.list(OPERATOR, "nobody")).rejects.toMatchObject(missing)
    })
})

describe("pictures, refusals and the last shop", () => {
    it("keeps a logo, serves it by its id and drops it when it is taken away", async () => {
        const { shops } = await build()

        const { places } = await shops.update("tiem-mau", { places: { sample: { logo: pngUrl() } } })
        const id = places.sample?.logo ?? ""

        await expect(shops.picture(id)).resolves.toMatchObject({ type: "image/png" })
        await shops.update("tiem-mau", { places: { sample: { logo: null } } })
        await expect(shops.picture(id)).rejects.toMatchObject(missing)
    })

    it.each([
        { name: " " },
        { name: "Second", places: { sample: { logo: "data:image/svg+xml;base64,PHN2Zy8+" } } },
        { name: "Second", places: { sample: { phone: "12" } } },
        { name: "Second", bankAccounts: [] },
        { name: "Second", bankAccounts: [{ bank: "Nobody", number: "0000999901" }] },
        { name: "Second", bankAccounts: [{ bank: "ACB", number: "0000111122" }] },
    ])("refuses %j and adds nothing", async (input) => {
        const { shops } = await build()

        await expect(shops.create(input, OPERATOR)).rejects.toMatchObject(invalid)
        await expect(shops.list(OPERATOR)).resolves.toHaveLength(1)
    })

    it("removes a shop with its connections, but never the last one", async () => {
        const { shops, view } = await build()
        const second = await shops.create({ name: "Second" }, OPERATOR)

        await shops.remove(second.id)

        await expect(view.vendor("sample", { shop: second.id })).rejects.toMatchObject(missing)
        await expect(shops.remove("tiem-mau")).rejects.toMatchObject(invalid)
    })

    it("resets one shop and leaves the settings of both", async () => {
        const { shops, setup, view } = await build()
        const second = await shops.create({ name: "Second" }, OPERATOR)
        const choice = { shop: second.id }
        await setup.app("sample", { webhookUrl: "http://127.0.0.1:9/second" }, choice)
        await setup.mode("sample", { mode: "slow" }, choice)
        await setup.mode("sample", { mode: "slow" })

        await setup.reset(choice)

        await expect(view.vendor("sample", choice)).resolves.toMatchObject({
            mode: { mode: "normal" },
            settings: { webhookUrl: "http://127.0.0.1:9/second" },
        })
        await expect(view.vendor("sample")).resolves.toMatchObject({ mode: { mode: "slow" } })
    })
})

describe("the shops of persons, where each has their own", () => {
    const perPerson = () => build([OPERATOR.id])

    it("keeps a changed person with who added them", async () => {
        const { people } = await perPerson()
        const added = await people.create({ name: "Only mine" }, AN)

        await people.update(added.id, { name: "Still mine" }, AN)

        await expect(people.list(AN)).resolves.toContainEqual({ ...added, name: "Still mine" })
        expect((await people.list(BINH)).map(({ id }) => id)).not.toContain(added.id)
    })

    it.each(["a saved file", "the sample", "a reset of everything"])("outlive %s, with keys and log", async (by) => {
        const { shops, people, view, worlds, setup, log } = await perPerson()
        const [mine] = await shops.list(AN)
        const choice = { shop: mine?.id ?? "" }
        const added = await people.create({ name: "Only mine" }, AN)
        await setup.app("sample", { webhookUrl: "http://127.0.0.1:9/hook" }, choice)
        const before = await view.vendor("sample", choice)
        const file = await worlds.file(OPERATOR)

        if (by === "a saved file") await worlds.load(file)
        else if (by === "the sample") await worlds.sample()
        else await setup.reset()

        expect(file.shops).toHaveLength(1)
        await expect(shops.list(AN)).resolves.toMatchObject([{ id: mine?.id }])
        await expect(view.vendor("sample", choice)).resolves.toEqual(before)
        expect((await people.list(AN)).map(({ id }) => id)).toContain(added.id)
        expect(log.read(choice).entries.map(({ target }) => target)).toContain("/_sim/app/sample")
    })

    it("are not replaced by a file that has the id of one", async () => {
        const { shops, worlds } = await perPerson()
        const [mine] = await shops.list(AN)
        const file = await worlds.file(OPERATOR)
        const taken = { ...file, shops: file.shops.map((shop) => ({ ...shop, id: mine?.id })) }

        await expect(worlds.check(taken)).resolves.toMatchObject({
            ok: false,
            problems: [{ at: "shops[0].id", code: "shop-taken" }],
        })
    })

    it("never become the one that answers for nobody", async () => {
        const { shops, view } = await perPerson()
        await shops.list(AN)

        await expect(shops.remove("tiem-mau")).rejects.toMatchObject(invalid)
        const second = await shops.create({ name: "Second" }, OPERATOR)
        await shops.remove("tiem-mau")

        await expect(view.vendor("sample")).resolves.toMatchObject({ shop: second.id })
    })

    it("make room for a newcomer when they were never used, and only then", async () => {
        const { shops, setup } = await perPerson()
        const visitors = Array.from({ length: SHOPS_OF_ALL_MAX - 1 }, (_, index) => ({
            id: `visitor-${index}`,
        }))
        await Promise.all(visitors.map((visitor) => shops.list(visitor)))
        const [used, unused] = await Promise.all(visitors.slice(0, 2).map((visitor) => shops.list(visitor)))
        await setup.app("sample", { webhookUrl: "http://127.0.0.1:9/hook" }, { shop: used?.[0]?.id })

        await expect(shops.list(AN)).resolves.toHaveLength(1)

        await expect(shops.list(OPERATOR, used?.[0]?.id)).resolves.toHaveLength(1)
        await expect(shops.list(OPERATOR, unused?.[0]?.id)).rejects.toMatchObject(missing)
    })
})
