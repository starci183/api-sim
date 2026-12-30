import { Test } from "@nestjs/testing"
import { SAMPLE_ACCOUNT, samplePlace } from "@tests/fixtures/builders/simulation.builder"
import { SAMPLE_SHOP } from "./shop.policy"
import { joinedReport, writeWorld } from "./world-write.policy"

const SUBJECT: unique symbol = Symbol("simulation.world-write.policy")

/** What is under test. */
interface Subject {
    readonly joinedReport: typeof joinedReport
    readonly writeWorld: typeof writeWorld
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { joinedReport, writeWorld } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = new Date("2026-01-15T03:00:00.000Z")

const PERSON = { id: "p-an", name: "An", email: "an@example.test", phone: "84900000001", color: "teal" }

describe("a world written as a file", () => {
    it("holds what each vendor shows beyond the plain name, and the balance before the first transfer", async () => {
        const { writeWorld: write, joinedReport: join } = await build()
        const transfer = {
            accountId: "1",
            amount: 200,
            direction: "in" as const,
            content: "a",
            at: "2026-01-14T00:00:00Z",
        }
        const fields = { propertyId: "100001", code: "sample-code" }
        const place = samplePlace({ name: SAMPLE_SHOP.name, address: "1 Road", fields })
        const report = join([{ transactions: [transfer], balances: { "1": 5_000_200 } }, { posts: [] }])

        const file = write({
            name: "",
            people: [PERSON],
            shops: [{ shop: { ...SAMPLE_SHOP, places: { sample: place } }, report }],
            vendors: [{ id: "sample", title: "Sample", form: SAMPLE_ACCOUNT }],
            pictures: {},
            nameOf: () => undefined,
            now: NOW,
        })

        const [shop] = file.shops
        expect(shop?.places?.sample).toMatchObject({ address: "1 Road" })
        expect(shop?.places?.sample?.name).toBeUndefined()
        expect(shop?.bankAccounts?.map(({ id, balance }) => [id, balance])).toEqual([
            ["1", 5_000_000],
            ["2", 1_200_000],
        ])
        expect(shop?.keys).toBeUndefined()
    })

    it("leaves out who is gone and what is empty, and puts no time after now", async () => {
        const { writeWorld: write } = await build()
        const comment = { personId: "p-an", text: "hi", at: "2026-02-01T00:00:00.000Z", replies: [] }
        const post = { on: "facebook" as const, text: "p", picture: "gone", likes: 1, at: "2026-01-01T00:00:00.000Z" }
        const message = { from: "customer" as const, text: "", picture: null, at: "2026-01-01T00:00:00.000Z" }

        const file = write({
            name: "Now",
            people: [PERSON],
            shops: [
                {
                    shop: SAMPLE_SHOP,
                    report: {
                        posts: [{ ...post, comments: [comment, { ...comment, personId: "p-gone" }] }],
                        conversations: [{ on: "zalo", personId: "p-an", messages: [message] }],
                        reviews: [
                            {
                                personId: "p-gone",
                                name: "Gone",
                                stars: 3,
                                text: "",
                                at: "2026-01-01T00:00:00.000Z",
                                reply: null,
                            },
                        ],
                    },
                },
            ],
            vendors: [],
            pictures: {},
            nameOf: () => undefined,
            now: NOW,
        })

        expect(file.shops[0]?.posts).toEqual([
            {
                on: "facebook",
                text: "p",
                likes: 1,
                at: "2026-01-01T00:00:00.000Z",
                comments: [{ from: "p-an", text: "hi", at: "2026-01-15T03:00:00.000Z" }],
            },
        ])
        expect(file.shops[0]?.conversations).toEqual([])
    })
})

describe("the reports of the vendors", () => {
    it("joins the reports of the vendors, the oldest first", async () => {
        const { joinedReport: join } = await build()
        const transfer = {
            accountId: "1",
            amount: 1,
            direction: "in" as const,
            content: "a",
            at: "2026-01-02T00:00:00Z",
        }

        const { transactions } = join([
            { transactions: [transfer] },
            { transactions: [{ ...transfer, at: "2026-01-01T00:00:00Z" }] },
        ])

        expect(transactions.map(({ at }) => at)).toEqual(["2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z"])
    })
})
