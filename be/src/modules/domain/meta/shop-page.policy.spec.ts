import { Test } from "@nestjs/testing"
import { sampleOpening, samplePlace } from "@tests/fixtures/builders/simulation.builder"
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

describe("the Page of a shop", () => {
    it("has the fixed ids at the built-in shop and other ones, always the same, elsewhere", async () => {
        const { formOfShop: form, pageOfShop: page } = await build()
        const second = { ...shop, id: "second" }

        expect(page(shop, null)).toMatchObject({ id: "100900000000001", instagramId: "17840000000000001" })
        expect(form(shop, page(shop, null))).toMatchObject({ id: "200900000000001", pageId: "100900000000001" })
        expect(page(second, null)).toEqual(page(second, null))
        expect(
            new Set([page(second, null).id, page({ ...shop, id: "third" }, null).id, page(shop, null).id]).size,
        ).toBe(3)
        expect(page(second, null).instagramId).toMatch(/^1784\d{13}$/)
    })

    it("shows a changed shop and keeps its ids and subscriptions", async () => {
        const { metaDress: dress } = await build()
        const state = metaSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        state.pages[0]?.subscribedFields.push("feed")

        dress(state, shop, samplePlace({ name: "New name", followers: 7, fields: { handle: "new.name" } }))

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

describe("the Page id a shop asks for", () => {
    const OWN = "555000111222333"

    it("is the id of the Page from the start, everywhere the books of the shop name the Page", async () => {
        await build()
        const place = samplePlace({ fields: { handle: "tiem.mau", pageId: OWN } })
        const state = metaSeed(new Date("2026-01-15T03:00:00.000Z"), { ...sampleOpening(), place })

        expect(state.pages[0]?.id).toBe(OWN)
        expect(JSON.stringify(state)).not.toContain("100900000000001")
        expect(state.conversations.every((chat) => chat.pageId === OWN)).toBe(true)
        expect(state.tokens[0]?.pageIds).toEqual([OWN])
    })

    it("replaces the old id when the shop is changed", async () => {
        const { metaDress: dress } = await build()
        const state = metaSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

        dress(state, shop, samplePlace({ fields: { handle: "tiem.mau", pageId: OWN } }))

        expect(state.pages[0]?.id).toBe(OWN)
        expect(JSON.stringify(state)).not.toContain("100900000000001")
        expect(
            state.posts.filter((post) => post.platform === "messenger").every((post) => post.id.startsWith(`${OWN}_`)),
        ).toBe(true)
    })
})
