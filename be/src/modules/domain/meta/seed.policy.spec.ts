import { Test } from "@nestjs/testing"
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
        const state = policy.metaSeed(new Date("2026-01-15T03:00:00.000Z"))
        expect(state.pages).toHaveLength(1)
        expect(state.pages[0]?.instagramId).toBeTruthy()
        expect(state.conversations.some((one) => one.platform === "instagram")).toBe(true)
        expect(state.posts.flatMap((post) => post.comments).length).toBeGreaterThan(0)
        expect(structuredClone(state)).toEqual(state)
    })

    it("lets the customers be answered at once and subscribes nothing", async () => {
        const policy = await build()
        const state = policy.metaSeed(new Date("2026-01-15T03:00:00.000Z"))
        expect(state.conversations.every((one) => one.lastCustomerAt !== null)).toBe(true)
        expect(state.pages[0]?.subscribedFields).toEqual([])
    })
})
