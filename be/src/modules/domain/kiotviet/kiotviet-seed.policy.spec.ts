import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { Test } from "@nestjs/testing"
import { kiotvietSeed } from "./kiotviet-seed.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.seed.policy")

/** The seeding. */
interface Subject {
    readonly kiotvietSeed: typeof kiotvietSeed
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { kiotvietSeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = new Date("2026-01-15T03:00:00.000Z")

describe("kiotvietSeed", () => {
    it("gives the built-in shop its history and fixed store number", async () => {
        const { kiotvietSeed } = await build()

        const store = kiotvietSeed(NOW, sampleOpening())

        expect(store.retailerId).toBe(700_123)
        expect([store.invoices.length, store.orders.length, store.customers.length]).toEqual([1, 1, 2])
        expect(store.products[1]?.stock[0]?.reserved).toBe(1)
    })

    it("gives a shop from a file goods and nothing sold, under a number of its own", async () => {
        const { kiotvietSeed } = await build()

        const opening = sampleOpening()
        const store = kiotvietSeed(NOW, {
            ...opening,
            shop: { ...opening.shop, id: "tiem-khac" },
            content: { posts: [], conversations: [], transactions: [] },
        })

        expect(store.retailerId).not.toBe(700_123)
        expect([store.invoices.length, store.customers.length, store.products.length]).toEqual([0, 0, 3])
    })
})
