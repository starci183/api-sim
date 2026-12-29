import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { metaSeed } from "./seed.policy"

const SUBJECT: unique symbol = Symbol("meta.seed.policy")
/** The functions under test. */
interface Subject {
    readonly metaSeed: typeof metaSeed
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ metaSeed }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the sample data", () => {
    it("is one shop with Instagram, posts, comments and conversations, and survives JSON", async () => {
        const policy = await build()
        const state = policy.metaSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        expect(state.pages).toHaveLength(1)
        expect(state.pages[0]?.instagramId).toBeTruthy()
        expect(state.conversations.some((one) => one.platform === "instagram")).toBe(true)
        expect(state.posts.flatMap((post) => post.comments).length).toBeGreaterThan(0)
        expect(structuredClone(state)).toEqual(state)
    })

    it("lets the customers be answered at once and subscribes nothing", async () => {
        const policy = await build()
        const state = policy.metaSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        expect(state.conversations.every((one) => one.lastCustomerAt !== null)).toBe(true)
        expect(state.pages[0]?.subscribedFields).toEqual([])
    })

    it("keeps the ids the sample always had, and opens a loaded shop with what its file tells", async () => {
        const policy = await build()
        const now = new Date("2026-01-15T03:00:00.000Z")
        const at = "2026-01-14T03:00:00.000Z"
        const answer = { personId: null, text: "BETA answer", at, replies: [] }
        const comment = { personId: "p-an", text: "BETA comment", at, replies: [answer] }
        const post = { likes: 4, at, comments: [] }
        const sample = policy.metaSeed(now, sampleOpening())
        const loaded = policy.metaSeed(now, {
            ...sampleOpening(),
            shop: { ...sampleOpening().shop, id: "second" },
            content: {
                posts: [
                    { ...post, on: "facebook", text: "BETA old", picture: null, comments: [comment] },
                    { ...post, on: "instagram", text: "BETA new", picture: "/_sim/pictures/abc" },
                ],
                conversations: [
                    { on: "zalo", personId: "p-an", messages: [] },
                    {
                        on: "instagram",
                        personId: "p-an",
                        messages: [{ from: "customer", text: "BETA hi", picture: null, at }],
                    },
                ],
                transactions: [],
            },
        })

        expect(sample.pages[0]).toMatchObject({ id: "100900000000001", instagramId: "17840000000000001" })
        expect(sample.posts[0]?.id).toMatch(/^100900000000001_\d{16}$/)
        expect(loaded.pages[0]?.id).toMatch(/^1\d{14}$/)
        expect(loaded.pages[0]?.id).not.toBe("100900000000001")
        expect(loaded.posts.map(({ message }) => message)).toEqual(["BETA new", "BETA old"])
        const [first, reply] = loaded.posts[1]?.comments ?? []
        expect([first?.profileId, reply?.profileId, reply?.parentId]).toEqual(["p-an", null, first?.id])
        expect(loaded.conversations).toMatchObject([{ platform: "instagram", lastCustomerAt: at }])
    })
})
