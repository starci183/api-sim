import { Test } from "@nestjs/testing"
import { googleReview } from "@tests/fixtures/builders/google.builder"
import type { GoogleReview } from "./google.contracts"
import { reviewPage, type GoogleReviewWish } from "./google-review-page.policy"
import { googleSeedLocation } from "./google-review-seed.policy"

const SUBJECT: unique symbol = Symbol("google.review.page.policy")

/** The functions under test. */
interface Subject {
    readonly reviewPage: typeof reviewPage
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { reviewPage } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const LOCATION = googleSeedLocation(new Date("2026-03-01T00:00:00.000Z"))
const WISH: GoogleReviewWish = { pageSize: null, pageToken: null, orderBy: null }

const placed = (reviews: ReadonlyArray<GoogleReview>) => reviews.map((review) => ({ location: LOCATION, review }))

/** `count` reviews, one a minute, the newest last. */
const many = (count: number) =>
    placed(
        Array.from({ length: count }, (_, index) =>
            googleReview({ id: `r${index}`, updated: new Date(index * 60_000).toISOString() }),
        ),
    )

describe("a page of reviews", () => {
    it.each([
        [null, 50],
        ["0", 50],
        ["20", 20],
        ["200", 50],
    ])("holds for the size %j %i of them", async (pageSize, held) => {
        const subject = await build()

        const page = subject.reviewPage(many(60), ["l"], { ...WISH, pageSize })

        expect(page).toMatchObject({ entries: { length: held } })
    })

    it("walks four pages to the last review, each once, and gives no token after it", async () => {
        const subject = await build()
        const all = many(70)
        const seen: Array<string> = []
        let pageToken: string | null = null

        for (let page = 0; page < 4; page += 1) {
            const answer = subject.reviewPage(all, ["l"], { pageSize: "20", pageToken, orderBy: "updateTime desc" })
            if ("fault" in answer) break
            seen.push(...answer.entries.map(({ review }) => review.id))
            pageToken = answer.nextPageToken ?? null
        }

        expect(seen).toEqual(all.map(({ review }) => review.id).toReversed())
        expect(pageToken).toBeNull()
    })

    it("keeps reviews of one instant and equal stars apart by their id", async () => {
        const subject = await build()
        const twins = placed([googleReview({ id: "b" }), googleReview({ id: "a" })])

        const first = subject.reviewPage(twins, ["l"], { ...WISH, pageSize: "1", orderBy: "rating" })
        const token = "nextPageToken" in first ? (first.nextPageToken ?? null) : null
        const second = subject.reviewPage(twins, ["l"], { pageSize: "1", pageToken: token, orderBy: "rating" })

        expect(first).toMatchObject({ entries: [{ review: { id: "a" } }] })
        expect(second).toEqual({ entries: [twins[0]] })
    })

    it("refuses the token of other locations", async () => {
        const subject = await build()
        const first = subject.reviewPage(many(2), ["l"], { ...WISH, pageSize: "1" })
        const pageToken = "nextPageToken" in first ? (first.nextPageToken ?? null) : null

        expect(subject.reviewPage(many(2), ["m"], { ...WISH, pageToken })).toEqual({ fault: "Invalid page token." })
    })
})
