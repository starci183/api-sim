import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { META_SEED_COPY } from "./messages/meta.messages"
import { metaSeed } from "./seed.policy"
import { formOfShop, metaDress, pageOfShop } from "./shop-page.policy"

const SUBJECT: unique symbol = Symbol("meta.shop-page.policy")

/** The functions under test. */
interface Subject {
    readonly formOfShop: typeof formOfShop
    readonly metaDress: typeof metaDress
    readonly pageOfShop: typeof pageOfShop
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { formOfShop, metaDress, pageOfShop } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const { shop } = sampleOpening()

const shownAs = (change: object) => ({
    ...shop,
    accounts: { ...shop.accounts, facebook: { ...shop.accounts.facebook, ...change } },
})

describe("the Page of a shop", () => {
    it("has the fixed ids at the built-in shop and other ones, always the same, elsewhere", async () => {
        const { formOfShop: form, pageOfShop: page } = await build()
        const second = { ...shop, id: "second" }

        expect(page(shop)).toMatchObject({ id: "100900000000001", instagramId: "17840000000000001" })
        expect(form(shop, page(shop))).toMatchObject({ id: "200900000000001", pageId: "100900000000001" })
        expect(page(second)).toEqual(page(second))
        expect(new Set([page(second).id, page({ ...shop, id: "third" }).id, page(shop).id]).size).toBe(3)
        expect(page(second).instagramId).toMatch(/^1784\d{13}$/)
    })

    it("shows a changed shop and keeps its ids and subscriptions", async () => {
        const { metaDress: dress } = await build()
        const state = metaSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        state.pages[0]?.subscribedFields.push("feed")

        dress(state, shownAs({ name: "New name", kind: "", handle: "new.name", followers: 7 }))

        expect(state.pages).toEqual([
            {
                id: "100900000000001",
                instagramId: "17840000000000001",
                name: "New name",
                category: META_SEED_COPY.pageCategory,
                instagramUsername: "new.name",
                followers: 7,
                subscribedFields: ["feed"],
            },
        ])
    })
})
