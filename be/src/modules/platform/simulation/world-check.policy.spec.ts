import { Test } from "@nestjs/testing"
import { simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { fileProblems } from "./world-check.policy"

const SUBJECT: unique symbol = Symbol("simulation.world-check.policy")

/** What is under test. */
interface Subject {
    readonly fileProblems: typeof fileProblems
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { fileProblems } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = new Date("2026-01-15T03:00:00.000Z")
const VENDOR = simulationVendor({
    chatPlaces: ["zalo"],
    postPlaces: ["facebook", "instagram"],
    account: { shows: ["logo"], fields: [] },
})

const problemsOf = async (change: object, ofSecond: object = {}): Promise<Array<string>> => {
    const { fileProblems: check } = await build()
    const file = { ...twoShops(), ...change }
    const shops = file.shops.map((shop, index) => (index === 1 ? { ...shop, ...ofSecond } : shop))
    return check({ ...file, shops }, NOW, [VENDOR]).map(({ at, code }) => `${at} ${code}`)
}

describe("what one part of a world file says of another", () => {
    it("holds for the two sample shops", async () => {
        await expect(problemsOf({})).resolves.toEqual([])
    })

    it.each([
        [
            {
                people: [
                    { id: "p-an", name: "A" },
                    { id: "p-an", name: "B" },
                ],
            },
            "people[1].id double",
        ],
        [{ people: [{ id: "shop", name: "A" }] }, "people[0].id form"],
        [{ people: [{ id: "p", name: "A", phone: "12" }] }, "people[0].phone phone"],
        [{ people: [{ id: "p", name: "A", email: "a b@x" }] }, "people[0].email form"],
        [
            { pictures: { blue: "https://example.test/x.png", green: twoShops().pictures?.green ?? "" } },
            "pictures.blue not-a-picture",
        ],
        [{ shops: [...twoShops().shops, { id: "tiem-mau", name: "Again" }] }, "shops[2].id double"],
    ])("fails for %j", async (change, expected) => {
        await expect(problemsOf(change)).resolves.toContain(expected)
    })

    it.each([
        [{ cover: "red" }, "shops[1].cover no-picture"],
        [{ places: { sample: { logo: "red" } } }, "shops[1].places.sample.logo no-picture"],
        [{ phone: "12" }, "shops[1].phone phone"],
        [{ bankAccounts: [{ bank: "ACB", number: "0000555501" }] }, "shops[1].bankAccounts[0].number double"],
        [{ posts: [{ on: "facebook", text: " ", at: "-1d" }] }, "shops[1].posts[0] empty"],
        [{ posts: [{ on: "instagram", text: "x", at: "-1d" }] }, "shops[1].posts[0].picture required"],
        [
            { posts: [{ on: "facebook", text: "x", at: "-1d", comments: [{ from: "p-x", text: "a", at: "-1h" }] }] },
            "shops[1].posts[0].comments[0].from no-person",
        ],
        [{ posts: [{ on: "facebook", text: "x", at: "2027-01-01T00:00:00Z" }] }, "shops[1].posts[0].at future"],
        [
            {
                conversations: ["p-an", "p-an"].map((person) => ({
                    on: "zalo",
                    person,
                    messages: [{ from: "shop", text: "a", at: "-1d" }],
                })),
            },
            "shops[1].conversations[1] double",
        ],
        [
            { conversations: [{ on: "telegram", person: "p-an", messages: [{ from: "shop", text: "a", at: "-1d" }] }] },
            "shops[1].conversations[0].on place",
        ],
        [
            { transactions: [{ account: "other", amount: 1, content: "", at: "-1d" }] },
            "shops[1].transactions[0].account no-account",
        ],
        [{ reviews: [{ person: "p-x", stars: 5, at: "-1d" }] }, "shops[1].reviews[0].person no-person"],
        [{ reviews: [{ person: "p-an", name: "A", stars: 5, at: "-1d" }] }, "shops[1].reviews[0].name unknown"],
        [
            { reviews: [1, 2].map((stars) => ({ person: "p-an", stars, at: "-1d" })) },
            "shops[1].reviews[1].person double",
        ],
        [
            { reviews: [{ stars: 5, at: "-1d", reply: { text: "a", at: "2027-01-01T00:00:00Z" } }] },
            "shops[1].reviews[0].reply.at future",
        ],
        [{ keys: [{ vendor: "nobody" }] }, "shops[1].keys[0].vendor place"],
        [{ keys: [{ vendor: "sample", account: "other" }] }, "shops[1].keys[0].account no-account"],
        [{ keys: [{ vendor: "sample", values: { nope: "1" } }] }, "shops[1].keys[0].values.nope key"],
        [{ keys: [{ vendor: "sample", values: { auth: "maybe" } }] }, "shops[1].keys[0].values.auth choice"],
    ])("fails for a shop with %j", async (ofSecond, expected) => {
        await expect(problemsOf({}, ofSecond)).resolves.toEqual([expected])
    })
})
