import { Test } from "@nestjs/testing"
import { simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { OPERATOR, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { isRecord } from "@modules/platform/primitives"
import { ControlProfileService } from "./control-profile.service"
import { ControlSetupService } from "./control-setup.service"
import { ControlShopService } from "./control-shop.service"
import { ControlViewService } from "./control-view.service"
import { ControlWorldService } from "./control-world.service"
import type { ShopContent, SimulationVendor } from "@modules/platform/simulation-vendor"

/** World files on a running engine: put in place whole or not at all, and never a word of one shop at another. */

const SUBJECT: unique symbol = Symbol("simulation.world.safety")

/** What each data was opened with; the engine hands the vendor its data back as an unknown. */
const opened = new WeakMap<object, ShopContent>()

/** A vendor that holds the transfers and names what it was opened with. */
const vendor: SimulationVendor = simulationVendor({
    settings: [{ key: "apiKey", kind: "secret", initial: { prefix: "key_", hex: 8 }, identity: true }],
    seed: (_now, { shop, content }) => {
        const state = { shop: shop.id, content }
        if (content !== "sample") opened.set(state, content)
        return state
    },
    tell: (state) => {
        const { transactions = [] } = (isRecord(state) ? opened.get(state) : undefined) ?? {}
        return { transactions }
    },
    chatPlaces: ["zalo"],
    postPlaces: ["facebook"],
    account: { shows: ["logo", "followers", "verified"], fields: [], sample: { followers: 1 } },
})

const build = async () => {
    const served = vendor
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => served }, ...simulationProviders(served)],
    }).compile()
    return {
        worlds: moduleRef.get(ControlWorldService),
        shops: moduleRef.get(ControlShopService),
        people: moduleRef.get(ControlProfileService),
        setup: moduleRef.get(ControlSetupService),
        view: moduleRef.get(ControlViewService),
    }
}

type Built = Awaited<ReturnType<typeof build>>

/** Everything a load could change. */
const picture = async ({ shops, people, view }: Built) => ({
    shops: structuredClone(await shops.list(OPERATOR)),
    people: structuredClone(await people.list(OPERATOR)),
    vendor: structuredClone(await view.vendor("sample")),
    lines: (await view.lines({})).last,
})

describe("a world file", () => {
    it("loads the shops, people and what happened, each at its own shop", async () => {
        const built = await build()

        await expect(built.worlds.load(twoShops())).resolves.toMatchObject({
            ok: true,
            name: "Two shops",
            shops: [
                { id: "tiem-mau", isKnown: true },
                { id: "quan-thu-hai", isKnown: false },
            ],
            people: 2,
            transactions: 3,
        })

        await expect(built.people.list(OPERATOR)).resolves.toMatchObject([{ id: "p-an" }, { id: "p-binh" }])
        const [one, two] = await Promise.all([
            built.view.vendor("sample"),
            built.view.vendor("sample", { shop: "quan-thu-hai" }),
        ])
        expect(JSON.stringify(one)).toContain("ALPHA order 1")
        expect(JSON.stringify(one)).not.toContain("BETA")
        expect(JSON.stringify(two)).toContain("BETA order 1")
        expect(JSON.stringify(two)).not.toContain("ALPHA")
    })

    it("spreads what the shop says to every vendor, and takes the vendor's own word first", async () => {
        const { worlds, shops } = await build()
        const file = twoShops()
        const [first, second] = file.shops
        const own = { ...first, places: { sample: { name: "Only there", followers: 3 } } }

        await worlds.load({ ...file, shops: [own, second] })

        const [one, two] = await shops.list(OPERATOR)
        expect(one?.places.sample).toMatchObject({ name: "Only there", followers: 3, verified: true })
        expect(two?.places.sample).toMatchObject({ name: "Quan Thu Hai", followers: 0, verified: false })
        expect(one?.places.sample?.logo).not.toBeNull()
    })
})

describe("a wrong world file", () => {
    it("refuses a wrong file whole, names every place, and changes nothing", async () => {
        const built = await build()
        const before = await picture(built)
        const file = twoShops()
        const [first, second] = file.shops
        const wrong = {
            ...file,
            shops: [
                { ...first, logo: "red" },
                {
                    ...second,
                    posts: [{ on: "instagram", text: "x", picture: "green", at: "-1d" }],
                    conversations: [{ on: "zalo", person: "p-nobody", messages: [{ from: "customer", at: "-1d" }] }],
                    transactions: [{ amount: 5, direction: "out", content: "", at: "tomorrow" }],
                },
            ],
        }

        const check = await built.worlds.check(wrong)
        await expect(built.worlds.load(wrong)).rejects.toHaveProperty(
            "params.message",
            expect.stringContaining("shops[0].logo: There is no picture red in this file."),
        )

        expect(check.ok).toBe(false)
        expect(check.problems.map(({ at, code }) => `${at} ${code}`)).toEqual([
            "shops[0].logo no-picture",
            "shops[1].posts[0].on place",
            "shops[1].conversations[0].person no-person",
            "shops[1].conversations[0].messages[0] empty",
            "shops[1].transactions[0].at time",
        ])
        await expect(picture(built)).resolves.toEqual(before)
    })

    it.each([
        ["no object", "text", " type"],
        ["another version", { ...twoShops(), apiSimWorld: 2 }, "apiSimWorld version"],
        ["no version", { ...twoShops(), apiSimWorld: undefined }, "apiSimWorld required"],
        ["an unknown field", { ...twoShops(), token: "x" }, "token unknown"],
        ["no shop", { ...twoShops(), shops: [] }, "shops few"],
        ["a page as a picture", { ...twoShops(), pictures: { blue: "x", green: "x" } }, "pictures.blue not-a-picture"],
    ])("names the mistake of a file with %s", async (_name, file, expected) => {
        const { worlds } = await build()

        const { problems } = await worlds.check(file)

        expect(problems.map(({ at, code }) => `${at} ${code}`)).toContain(expected)
    })

    it("refuses money an account does not have", async () => {
        const { worlds } = await build()
        const file = twoShops()
        const [, second] = file.shops
        const transactions = [{ amount: 1, direction: "out", content: "", at: "-1d" }]

        const { problems } = await worlds.check({ ...file, shops: [{ ...second, transactions }] })

        expect(problems).toMatchObject([{ at: "shops[0].transactions[0].amount", code: "balance" }])
    })
})

describe("after a load", () => {
    it("returns to the loaded world on a reset, and to the built-in sample only when asked", async () => {
        const { worlds, setup, shops, people } = await build()
        await worlds.load(twoShops())
        await shops.create({ name: "By hand" }, OPERATOR)
        await people.remove("p-binh", OPERATOR)

        await setup.reset()
        await expect(shops.list(OPERATOR)).resolves.toMatchObject([{ id: "tiem-mau" }, { id: "quan-thu-hai" }])
        await expect(people.list(OPERATOR)).resolves.toHaveLength(2)

        await worlds.sample()
        await setup.reset()
        await expect(shops.list(OPERATOR)).resolves.toMatchObject([
            { id: "tiem-mau", places: { sample: { followers: 1 } } },
        ])
        await expect(people.list(OPERATOR)).resolves.toHaveLength(5)
    })

    it("keeps the keys and address of a shop with the same id through a load, a reset and a second load", async () => {
        const { worlds, setup, view } = await build()
        const { settings } = await setup.app("sample", { webhookUrl: "http://127.0.0.1:9/mine" })

        await worlds.load(twoShops())
        await setup.reset()
        await worlds.load(twoShops())

        await expect(view.vendor("sample")).resolves.toMatchObject({ settings })
    })
})

/** The shops as a person sees them: a picture gets another id each time it is kept, so here it is only a picture. */
const withoutIds = (shops: unknown): string => JSON.stringify(shops).replaceAll(/"[0-9a-f]{32}"/g, '"a picture"')

describe("the download", () => {
    it("downloads a file that loads again to the same world, without a key unless it is asked", async () => {
        const { worlds, setup, shops } = await build()
        await worlds.load(twoShops())
        const { settings } = await setup.app("sample", { webhookUrl: "http://127.0.0.1:9/mine" })
        const loaded = structuredClone(await shops.list(OPERATOR))

        const plain = await worlds.file(OPERATOR, false)
        const open = await worlds.file(OPERATOR, true)
        const key = settings.values.apiKey ?? ""

        expect(JSON.stringify(plain)).not.toContain(key)
        expect(JSON.stringify(plain)).not.toContain("127.0.0.1:9")
        expect(open.shops[0]?.keys).toEqual([
            { vendor: "sample", webhookUrl: "http://127.0.0.1:9/mine", values: { apiKey: key } },
        ])
        await worlds.sample()
        await worlds.load(structuredClone(plain))
        const again = await worlds.file(OPERATOR, false)
        expect(withoutIds(await shops.list(OPERATOR))).toBe(withoutIds(loaded))
        expect(again.pictures).toEqual(plain.pictures)
        expect(again.shops[1]?.transactions).toEqual(plain.shops[1]?.transactions)
    })

    it("brings the keys of a file with keys, but not one that two shops would share", async () => {
        const { worlds, view } = await build()
        const file = twoShops()
        const keysOf = (apiKey: string) => [{ vendor: "sample", values: { apiKey } }]
        const [first, second] = file.shops

        await worlds.load({ ...file, shops: [{ ...first, keys: keysOf("from-file") }, second] })
        await expect(view.vendor("sample")).resolves.toMatchObject({ settings: { values: { apiKey: "from-file" } } })

        const shared = { ...file, shops: [first, second].map((shop) => ({ ...shop, keys: keysOf("same") })) }
        const taken = { ...file, shops: [first, { ...second, keys: keysOf("from-file") }] }
        await expect(worlds.check(shared)).resolves.toMatchObject({ problems: [{ code: "key-taken" }] })
        await expect(worlds.check(taken)).resolves.toMatchObject({ problems: [{ code: "key-taken" }] })
    })
})
