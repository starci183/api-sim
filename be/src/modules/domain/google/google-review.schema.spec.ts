import { Test } from "@nestjs/testing"
import { googleReplySchema, googleReviewActionSchema, googleReviewBatchSchema } from "./google-review.schema"

const SUBJECT: unique symbol = Symbol("google.review.schema")

/** The schemas under test. */
interface Subject {
    readonly googleReplySchema: typeof googleReplySchema
    readonly googleReviewActionSchema: typeof googleReviewActionSchema
    readonly googleReviewBatchSchema: typeof googleReviewBatchSchema
}

/** The schemas, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useFactory: () => ({ googleReplySchema, googleReviewActionSchema, googleReviewBatchSchema }),
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("what the review calls take", () => {
    it.each([
        ["x".repeat(4096), true],
        ["x".repeat(4097), false],
        [" \n", false],
    ])("reads a reply by its bytes and its words, case %#", async (comment, fits) => {
        const subject = await build()

        expect(subject.googleReplySchema.safeParse({ comment }).success).toBe(fits)
    })

    it.each([
        [0, false],
        [1, true],
        [50, true],
        [51, false],
    ])("reads a batch of %i locations: %j", async (count, fits) => {
        const subject = await build()
        const locationNames = Array.from({ length: count }, (_, index) => `accounts/1/locations/${index}`)

        expect(subject.googleReviewBatchSchema.safeParse({ locationNames }).success).toBe(fits)
    })

    it("takes whole stars from 1 to 5 and no field it does not know", async () => {
        const subject = await build()
        const fits = (change: Record<string, unknown>) =>
            subject.googleReviewActionSchema.safeParse({ locationId: "1", profileId: "p-an", stars: 5, ...change })
                .success

        expect([fits({}), fits({ stars: 0 }), fits({ stars: 1.5 }), fits({ name: "x" })]).toEqual([
            true,
            false,
            false,
            false,
        ])
    })
})
