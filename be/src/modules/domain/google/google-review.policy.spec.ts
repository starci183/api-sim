import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { googleReview } from "@tests/fixtures/builders/google.builder"
import type { GoogleState } from "./google.contracts"
import { googleSeedLocation } from "./google-review-seed.policy"
import { leaveReview, reviewResource } from "./google-review.policy"

const SUBJECT: unique symbol = Symbol("google.review.policy")

/** The functions under test. */
interface Subject {
    readonly leaveReview: typeof leaveReview
    readonly reviewResource: typeof reviewResource
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { leaveReview, reviewResource } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const DUNG = { id: "p-dung", name: "Pham Quoc Dung", email: "dung@example.test", phone: "84900000004", color: "orange" }

const contextOf = (now: string) => {
    const context = mock<SimulationContext<GoogleState>>()
    context.now.mockReturnValue(new Date(now))
    context.randomHex.mockReturnValue("a1")
    return context
}

describe("a review as the API shows it", () => {
    it.each([
        [1, "ONE"],
        [2, "TWO"],
        [3, "THREE"],
        [4, "FOUR"],
        [5, "FIVE"],
    ])("writes %i stars as %s", async (stars, word) => {
        const subject = await build()

        const shown = subject.reviewResource(googleSeedLocation(new Date(NOW)), googleReview({ stars }), true)

        expect(shown.starRating).toBe(word)
    })

    it("says the state of the reply only where Google does", async () => {
        const subject = await build()
        const location = googleSeedLocation(new Date(NOW))
        const review = googleReview({ reply: { comment: "Thanks", updated: NOW } })

        expect(subject.reviewResource(location, review, true).reviewReply).toEqual({
            comment: "Thanks",
            updateTime: NOW,
            reviewReplyState: "APPROVED",
        })
        expect(subject.reviewResource(location, review, false).reviewReply).toEqual({
            comment: "Thanks",
            updateTime: NOW,
        })
    })
})

describe("the time of a review", () => {
    it("rises even when the clock of the simulator was set back", async () => {
        const subject = await build()
        const location = googleSeedLocation(new Date(NOW))

        const review = subject.leaveReview(contextOf("2025-06-01T00:00:00.000Z"), location, DUNG, {
            stars: 1,
            comment: "Late",
        })

        expect(review).toMatchObject({ id: "sim_a1", updated: "2026-01-12T03:00:00.001Z" })
        expect(location.reviews.at(-1)).toBe(review)
    })
})
