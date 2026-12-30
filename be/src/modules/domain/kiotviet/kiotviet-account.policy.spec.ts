import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { KIOTVIET_ACCOUNT, kiotvietDress } from "./kiotviet-account.policy"
import { kiotvietSeed } from "./kiotviet-seed.policy"

const DRESS = Symbol("dress")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: DRESS, useValue: kiotvietDress }],
    }).compile()
    return { dress: moduleRef.get<typeof kiotvietDress>(DRESS) }
}

const opening = sampleOpening()
const store = () => kiotvietSeed(new Date("2026-01-15T03:00:00.000Z"), opening)

describe("KIOTVIET_ACCOUNT", () => {
    it("takes a store name in lower case and refuses one with a space", async () => {
        await build()
        const [retailer] = KIOTVIET_ACCOUNT?.fields ?? []

        expect([retailer?.pattern.test("tiemmau"), retailer?.pattern.test("Tiem Mau")]).toEqual([true, false])
    })
})

describe("KIOTVIET_ACCOUNT branch and other shops", () => {
    it("takes a branch name of 2 to 80 characters and refuses a single one", async () => {
        await build()
        const [, branch] = KIOTVIET_ACCOUNT?.fields ?? []

        expect(["Q1", "a", "a".repeat(81)].map((name) => branch?.pattern.test(name))).toEqual([true, false, false])
    })

    it("starts another shop with a numbered store name and the main branch", async () => {
        await build()
        const [retailer, branch] = (KIOTVIET_ACCOUNT?.fields ?? []).filter((field) => "initialElsewhere" in field)
        const elsewhere = typeof branch?.initialElsewhere === "function" ? branch.initialElsewhere("shop-2") : ""

        expect(retailer?.initialElsewhere).toEqual({ prefix: "cuahang", digits: 6 })
        expect(elsewhere).toBe(branch?.initial)
    })
})

describe("kiotvietDress", () => {
    it("keeps the seeded branch and takes the shop's name when it has no account here", async () => {
        const { dress } = await build()
        const state = store()
        const [seeded] = state.branches

        dress?.(state, opening.shop, null)

        expect(state.front).toEqual({ name: opening.shop.name, logo: null, retailer: "", branch: "" })
        expect(state.branches[0]).toEqual(seeded)
    })

    it("sets the front alone when the store has no branch", async () => {
        const { dress } = await build()
        const state = store()
        state.branches = []

        dress?.(state, opening.shop, null)

        expect([state.front?.name, state.branches]).toEqual([opening.shop.name, []])
    })

    it("names the first branch and the front from the shop's account", async () => {
        const { dress } = await build()
        const state = store()

        dress?.(state, opening.shop, {
            name: "Second",
            logo: null,
            cover: null,
            kind: "",
            description: "",
            greeting: "",
            phone: "",
            address: "1 Test Street",
            followers: 0,
            verified: false,
            fields: { retailer: "cuahang000001", branch: "North" },
        })

        expect(state.front).toEqual({ name: "Second", logo: null, retailer: "cuahang000001", branch: "North" })
        expect([state.branches[0]?.name, state.branches[0]?.address]).toEqual(["North", "1 Test Street"])
    })
})
