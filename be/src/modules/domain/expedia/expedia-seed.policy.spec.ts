import { Test } from "@nestjs/testing"
import { expediaSeed } from "./expedia-seed.policy"

const SUBJECT: unique symbol = Symbol("expedia.seed.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => expediaSeed }],
    }).compile()
    return moduleRef.get<typeof expediaSeed>(SUBJECT)
}

const SHOP = { id: "s", name: "Shop", places: {}, bankAccounts: [] }
const NOW = new Date("2026-01-15T03:00:00.000Z")

/** How a shop is opened, with its sample or without. */
type Opening = Parameters<typeof expediaSeed>[1]

describe("the data a shop starts with", () => {
    it("holds the sample stays, a thread and three reviews", async () => {
        const seed = await subject()

        const opening: Opening = { shop: SHOP, place: null, part: "", content: "sample" }

        const state = seed(NOW, opening)

        expect([state.reservations.length, state.threads.length, state.reviews.length]).toEqual([6, 1, 3])
    })

    it("holds nothing without the sample", async () => {
        const seed = await subject()

        const state = seed(NOW, {
            shop: SHOP,
            place: null,
            part: "",
            content: { posts: [], conversations: [], transactions: [] },
        })

        expect([state.reservations, state.threads, state.reviews, state.propertyId]).toEqual([[], [], [], ""])
    })
})
