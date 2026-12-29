import { Test } from "@nestjs/testing"
import { SimulationError } from "./errors/simulation.error"
import type { ShopInput } from "./shop-input.contracts"
import { inputPictures, newShop, withShopInput } from "./shop-input.policy"

const SUBJECT: unique symbol = Symbol("simulation.shop-input.policy")

/** What is under test. */
interface Subject {
    readonly inputPictures: typeof inputPictures
    readonly newShop: typeof newShop
    readonly withShopInput: typeof withShopInput
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { inputPictures, newShop, withShopInput } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NO_PICTURES = new Map<string, string>()

describe("a new shop", () => {
    it("shows its name at every place and has one made-up bank account", async () => {
        const { newShop: make } = await build()

        const shop = make("second", { name: " Second " }, NO_PICTURES)

        expect(Object.values(shop.accounts).map(({ name }) => name)).toEqual(Array.from({ length: 5 }, () => "Second"))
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

        const shop = make("second", { name: "Second", bankAccounts }, NO_PICTURES)

        expect(shop.bankAccounts.map(({ number, connection }) => [number, connection])).toEqual([
            ["0000777701", ""],
            ["0000777702", "0000777702"],
        ])
    })
})

describe("a changed shop", () => {
    it("keeps the connection of an account that stays, whatever its place in the list", async () => {
        const { newShop: make, withShopInput: change } = await build()
        const shop = make(
            "second",
            { name: "Second", bankAccounts: [{ bank: "ACB", number: "0000777701" }] },
            NO_PICTURES,
        )
        const bankAccounts = [
            { bank: "BIDV", number: "0000777702" },
            { id: "0000777701", bank: "ACB", number: "0000777709" },
        ]

        const changed = change(shop, { bankAccounts }, NO_PICTURES)

        expect(changed.bankAccounts.map(({ id, number, connection }) => [id, number, connection])).toEqual([
            ["0000777702", "0000777702", "0000777702"],
            ["0000777701", "0000777709", ""],
        ])
    })

    it("takes the kept id of a picture, and null takes the picture away", async () => {
        const { newShop: make, withShopInput: change, inputPictures: picturesOf } = await build()
        const input = { name: "Second", zalo: { logo: "data:one", cover: "data:two" } }
        const kept = new Map([
            ["data:one", "id-1"],
            ["data:two", "id-2"],
        ])

        const shop = make("second", input, kept)

        expect(picturesOf(input)).toEqual(["data:one", "data:two"])
        expect(shop.accounts.zalo).toMatchObject({ logo: "id-1", cover: "id-2" })
        expect(shop.accounts.google).toMatchObject({ logo: null, cover: null })
        expect(change(shop, { zalo: { logo: null } }, kept).accounts.zalo).toMatchObject({ logo: null, cover: "id-2" })
    })

    it.each<ShopInput>([
        { name: "" },
        { zalo: { name: "x".repeat(61) } },
        { zalo: { description: "x".repeat(301) } },
        { facebook: { followers: 1.5 } },
        { facebook: { followers: -1 } },
        { facebook: { handle: "a b" } },
        { google: { phone: "123" } },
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
        const shop = make("second", { name: "Second" }, NO_PICTURES)

        expect(() => change(shop, input, NO_PICTURES)).toThrow(SimulationError)
    })
})
