import { Test } from "@nestjs/testing"
import { SimulationError } from "./errors/simulation.error"
import type { ShopInput, ShopProfileInput } from "./shop-input.contracts"
import { inputPictures, newShop, withProfile, withShopInput } from "./shop-input.policy"
import { plainProfile } from "./shop.policy"

const SUBJECT: unique symbol = Symbol("simulation.shop-input.policy")

/** What is under test. */
interface Subject {
    readonly inputPictures: typeof inputPictures
    readonly newShop: typeof newShop
    readonly withProfile: typeof withProfile
    readonly withShopInput: typeof withShopInput
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { inputPictures, newShop, withProfile, withShopInput } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("a new shop", () => {
    it("has its name, no account at a vendor yet and one made-up bank account", async () => {
        const { newShop: make } = await build()

        const shop = make("second", { name: " Second " })

        expect([shop.name, shop.places]).toEqual(["Second", {}])
        expect(shop.bankAccounts[0]?.number).toMatch(/^0000\d{6}$/)
        expect(shop.bankAccounts).toEqual([
            {
                id: shop.bankAccounts[0]?.number,
                bank: "Vietcombank",
                number: shop.bankAccounts[0]?.number,
                holder: "SECOND",
                connection: "",
                balance: 0,
            },
        ])
    })

    it("connects the first of its bank accounts as the shop and each further one by itself", async () => {
        const { newShop: make } = await build()
        const bankAccounts = [
            { bank: "ACB", number: "0000 777 701" },
            { bank: "BIDV", number: "0000777702" },
        ]

        const shop = make("second", { name: "Second", bankAccounts })

        expect(shop.bankAccounts.map(({ number, connection }) => [number, connection])).toEqual([
            ["0000777701", ""],
            ["0000777702", "0000777702"],
        ])
    })
})

describe("a profile", () => {
    it("takes the kept id of a picture, and null takes the picture away", async () => {
        const { withProfile: change } = await build()
        const kept = new Map([["data:one", "id-1"]])

        const changed = change(plainProfile("Second"), { logo: "data:one" }, kept)

        expect(changed).toMatchObject({ logo: "id-1", cover: null })
        expect(change(changed, { logo: null }, kept)).toMatchObject({ logo: null })
    })

    it.each<ShopProfileInput>([
        { name: "x".repeat(61) },
        { description: "x".repeat(301) },
        { followers: 1.5 },
        { followers: -1 },
        { phone: "123" },
    ])("is refused with %j", async (input) => {
        const { withProfile: change } = await build()

        expect(() => change(plainProfile("Second"), input, new Map())).toThrow(SimulationError)
    })
})

describe("a changed shop", () => {
    it("keeps the connection of an account that stays, whatever its place in the list", async () => {
        const { newShop: make, withShopInput: change } = await build()
        const shop = make("second", { name: "Second", bankAccounts: [{ bank: "ACB", number: "0000777701" }] })
        const bankAccounts = [
            { bank: "BIDV", number: "0000777702" },
            { id: "0000777701", bank: "ACB", number: "0000777709" },
        ]

        const changed = change(shop, { bankAccounts })

        expect(changed.bankAccounts.map(({ id, number, connection }) => [id, number, connection])).toEqual([
            ["0000777702", "0000777702", "0000777702"],
            ["0000777701", "0000777709", ""],
        ])
    })

    it("brings the pictures of the accounts it sets", async () => {
        const { inputPictures: picturesOf } = await build()
        const places = { zalo: { logo: "data:one", cover: "data:two" }, meta: { logo: null } }

        expect(picturesOf({ name: "Second", places })).toEqual(["data:one", "data:two"])
        expect(picturesOf({ name: "Second" })).toEqual([])
    })

    it.each<ShopInput>([
        { name: "" },
        { bankAccounts: [{ id: "nobody", bank: "ACB", number: "0000777701" }] },
        { bankAccounts: [{ bank: "ACB", number: "12" }] },
        {
            bankAccounts: [
                { bank: "ACB", number: "0000777701" },
                { bank: "BIDV", number: "0000777701" },
            ],
        },
    ])("is refused with %j", async (input) => {
        const { newShop: make, withShopInput: change } = await build()
        const shop = make("second", { name: "Second" })

        expect(() => change(shop, input)).toThrow(SimulationError)
    })
})
