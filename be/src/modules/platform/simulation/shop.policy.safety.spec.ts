import { Test } from "@nestjs/testing"
import { simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { pngUrl } from "@tests/fixtures/builders/world.builder"
import { ControlSetupService } from "./control-setup.service"
import { ControlShopService } from "./control-shop.service"
import { ControlViewService } from "./control-view.service"
import { SimulationErrorCode } from "./errors/simulation.error"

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

const build = async () => {
    const served = simulationVendor({ account: ACCOUNT })
    const vendors = [served, simulationVendor({ id: "other", title: "Other", portOffset: 1, account: ACCOUNT })]
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => served }, ...simulationProviders(served, { vendors })],
    }).compile()
    return {
        shops: moduleRef.get(ControlShopService),
        setup: moduleRef.get(ControlSetupService),
        view: moduleRef.get(ControlViewService),
    }
}

describe("the shops", () => {
    it("starts with the built-in shop", async () => {
        const { shops } = await build()

        await expect(shops.list()).resolves.toMatchObject([{ id: "tiem-mau", places: { sample: { verified: true } } }])
    })

    it("adds a shop with keys of its own and nothing in it", async () => {
        const { shops, view } = await build()

        const shop = await shops.create({ name: "Second", places: { sample: { greeting: "Hello" } } })

        expect(shop.places.sample).toMatchObject({ name: "Second", greeting: "Hello", verified: false })
        expect(shop.places.other).toMatchObject({ name: "Second", greeting: "" })
        const [first, second] = await Promise.all([view.vendor("sample"), view.vendor("sample", { shop: shop.id })])
        expect(second.shop).toBe(shop.id)
        expect(second.settings.values.apiKey).not.toBe(first.settings.values.apiKey)
    })

    it("changes one vendor's account and no other", async () => {
        const { shops } = await build()
        const [before] = await shops.list()

        const after = await shops.update("tiem-mau", { places: { other: { name: "Page name", followers: 9 } } })

        expect(after.places.other).toEqual({ ...before?.places.other, name: "Page name", followers: 9 })
        expect(after.places.sample).toEqual(before?.places.sample)
        expect(after.name).toBe(before?.name)
    })

    it("tells of one shop alone when it is asked for that one, and refuses an unknown one", async () => {
        const { shops } = await build()
        const second = await shops.create({ name: "Second" })

        await expect(shops.list(second.id)).resolves.toEqual([second])
        await expect(shops.list("nobody")).rejects.toMatchObject(missing)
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

        await expect(shops.create(input)).rejects.toMatchObject(invalid)
        await expect(shops.list()).resolves.toHaveLength(1)
    })

    it("removes a shop with its connections, but never the last one", async () => {
        const { shops, view } = await build()
        const second = await shops.create({ name: "Second" })

        await shops.remove(second.id)

        await expect(view.vendor("sample", { shop: second.id })).rejects.toMatchObject(missing)
        await expect(shops.remove("tiem-mau")).rejects.toMatchObject(invalid)
    })

    it("resets one shop and leaves the settings of both", async () => {
        const { shops, setup, view } = await build()
        const second = await shops.create({ name: "Second" })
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
