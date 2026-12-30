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

describe("kiotvietDress", () => {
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
