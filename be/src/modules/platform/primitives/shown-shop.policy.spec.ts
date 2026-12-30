import { Test } from "@nestjs/testing"
import { shownShopOf } from "./shown-shop.policy"

const SUBJECT: unique symbol = Symbol("primitives.shown-shop.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: shownShopOf }],
    }).compile()
    return moduleRef.get<typeof shownShopOf>(SUBJECT)
}

describe("shownShopOf", () => {
    it("takes the name, logo, phone and domain from the account", async () => {
        const shown = await build()
        const place = { name: "Shop", logo: "pic", phone: "84900000001", fields: { shopDomain: "shop.example.test" } }

        expect(shown("Common", place)).toEqual({
            name: "Shop",
            logo: "pic",
            phone: "84900000001",
            domain: "shop.example.test",
        })
    })

    it("keeps only the common name without an account", async () => {
        const shown = await build()

        expect(shown("Common", null)).toEqual({ name: "Common", logo: null, phone: "", domain: "" })
    })
})
