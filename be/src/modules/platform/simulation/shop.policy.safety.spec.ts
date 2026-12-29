import { Test } from "@nestjs/testing"
import { simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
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

const build = async () => {
    const served = simulationVendor()
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => served }, ...simulationProviders(served)],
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

        await expect(shops.list()).resolves.toMatchObject([{ id: "tiem-mau", accounts: { zalo: { verified: true } } }])
    })

    it("adds a shop with keys of its own and nothing in it", async () => {
        const { shops, view } = await build()

        const shop = await shops.create({ name: "Second", zalo: { greeting: "Hello" } })

        expect(shop.accounts.zalo).toMatchObject({ name: "Second", greeting: "Hello", verified: false })
        expect(shop.accounts.facebook).toMatchObject({ name: "Second", greeting: "" })
        const [first, second] = await Promise.all([view.vendor("sample"), view.vendor("sample", { shop: shop.id })])
        expect(second.shop).toBe(shop.id)
        expect(second.settings.values.apiKey).not.toBe(first.settings.values.apiKey)
    })

    it("changes one place and no other", async () => {
        const { shops } = await build()
        const [before] = await shops.list()

        const after = await shops.update("tiem-mau", { facebook: { name: "Page name", followers: 9 } })

        expect(after.accounts.facebook).toEqual({ ...before?.accounts.facebook, name: "Page name", followers: 9 })
        expect(after.accounts.zalo).toEqual(before?.accounts.zalo)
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

        const { accounts } = await shops.update("tiem-mau", { zalo: { logo: pngUrl() } })
        const id = accounts.zalo.logo ?? ""

        await expect(shops.picture(id)).resolves.toMatchObject({ type: "image/png" })
        await shops.update("tiem-mau", { zalo: { logo: null } })
        await expect(shops.picture(id)).rejects.toMatchObject(missing)
    })

    it.each([
        { name: " " },
        { name: "Second", zalo: { logo: "data:image/svg+xml;base64,PHN2Zy8+" } },
        { name: "Second", facebook: { phone: "12" } },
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
