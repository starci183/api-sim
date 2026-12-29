import { twoShops } from "@tests/fixtures/builders/world.builder"
import { worldFileSchema } from "./world.schema"

const shop = (change: object): object => ({ shops: [{ id: "x", name: "X", ...change }] })

describe("the form of a world file", () => {
    it("takes the two sample shops as they stand", () => {
        expect(worldFileSchema.safeParse(twoShops())).toMatchObject({ success: true, data: twoShops() })
    })

    it.each([
        ["an eleventh shop", { shops: Array.from({ length: 11 }, () => twoShops().shops[0]) }],
        ["a shop id with a path in it", shop({ id: "../x" })],
        ["a bank nobody knows", shop({ bankAccounts: [{ bank: "No", number: "000011" }] })],
        ["a transfer of nothing", shop({ transactions: [{ amount: 0, content: "", at: "-1d" }] })],
        ["nobody", { people: [] }],
    ])("does not take %s", (_name, change) => {
        expect(worldFileSchema.safeParse({ ...twoShops(), ...change }).success).toBe(false)
    })
})
