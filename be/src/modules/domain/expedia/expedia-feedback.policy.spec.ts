import { Test } from "@nestjs/testing"
import { askExpedia, memberOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { feedbackRoots } from "./expedia-feedback.policy"
import { EXPEDIA_SAMPLE_REVIEWS } from "./expedia-seed.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.feedback.policy")

const REVIEWS = `query ($filter: ReviewFilter) {
    property(id: "12345678") {
        reviews(pageSize: 1, filter: $filter) {
            totalCount cursor reviews { id isEligibleForResponse response { status } }
        }
        aggregatedReviews(filters: { brandNames: [EXPEDIA, HOTELS] }) {
            brandsWithScores { brandName totalReviewsCount categoriesWithScore { value { score } } }
        }
    }
}`

const RESPOND = `mutation ($id: ID!) {
    setReviewResponse(propertyId: "12345678", propertyIdSource: EXPEDIA, reviewId: $id, body: { locale: "en-US", value: "Thanks" }) {
        status body { value }
    }
}`

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the review operations", () => {
    it("holds the one mutation", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => feedbackRoots }],
        }).compile()

        expect(moduleRef.get<typeof feedbackRoots>(SUBJECT)).toEqual(expect.any(Function))
    })

    it("returns approved reviews only, a page at a time, with the scores", async () => {
        const sim = await build()

        const answer = await askExpedia(sim, REVIEWS)
        const reviews = ["data", "property", "reviews"]
        const scores = ["data", "property", "aggregatedReviews", "brandsWithScores"]

        expect(memberOf(answer.json, ...reviews, "totalCount")).toBe(2)
        expect(memberOf(answer.json, ...reviews, "cursor")).toBe("MQ==")
        expect(memberOf(answer.json, ...scores, 0, "categoriesWithScore", 0, "value", "score")).toBe(4)
        expect(memberOf(answer.json, ...scores, 1, "totalReviewsCount")).toBe(0)
    })

    it("answers an eligible review once", async () => {
        const sim = await build()

        const answered = await askExpedia(sim, RESPOND, { id: EXPEDIA_SAMPLE_REVIEWS.open })
        const again = await askExpedia(sim, RESPOND, { id: EXPEDIA_SAMPLE_REVIEWS.open })
        const filtered = await askExpedia(sim, REVIEWS, { filter: { hasOwnerResponse: false } })

        expect(memberOf(answered.json, "data", "setReviewResponse", "status")).toBe("SUBMITTED")
        expect(memberOf(again.json, "errors", 0, "extensions", "code")).toBe("BAD_USER_INPUT")
        expect(memberOf(filtered.json, "data", "property", "reviews", "totalCount")).toBe(0)
    })
})
