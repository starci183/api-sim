import { Test } from "@nestjs/testing"
import { googleSeedLocation } from "./google-review-seed.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const SUBJECT: unique symbol = Symbol("google.review.seed.policy")

/** The functions under test. */
interface Subject {
    readonly googleSeedLocation: typeof googleSeedLocation
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { googleSeedLocation } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the sample shop", () => {
    it("has the words of every review and reply, and a reply a day after its review", async () => {
        const subject = await build()

        const { title, reviews } = subject.googleSeedLocation(new Date("2026-03-01T00:00:00.000Z"))

        expect(title).toBe(GOOGLE_MESSAGES.vi["seed.shop"])
        expect(reviews[2]).toEqual({
            id: "sim_review_late",
            profileId: null,
            displayName: GOOGLE_MESSAGES.vi["seed.customerLan"],
            isAnonymous: false,
            stars: 1,
            comment: GOOGLE_MESSAGES.vi["seed.reviewLate"],
            created: "2026-02-12T00:00:00.000Z",
            updated: "2026-02-12T00:00:00.000Z",
            reply: { comment: GOOGLE_MESSAGES.vi["seed.reviewLateReply"], updated: "2026-02-13T00:00:00.000Z" },
        })
        expect(reviews.map((review) => review.comment !== "")).toEqual([true, false, true, true, true])
    })

    it("gives a played person at most one review", async () => {
        const subject = await build()

        const { reviews } = subject.googleSeedLocation(new Date("2026-03-01T00:00:00.000Z"))

        expect(reviews.flatMap((review) => review.profileId ?? [])).toEqual(["p-binh", "p-chi"])
    })
})
