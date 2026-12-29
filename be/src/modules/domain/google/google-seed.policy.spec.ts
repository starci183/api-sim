import { Test } from "@nestjs/testing"
import { googleSeed } from "./google-seed.policy"

const SUBJECT: unique symbol = Symbol("google.seed.policy")

/** The functions under test. */
interface Subject {
    readonly googleSeed: typeof googleSeed
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { googleSeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Google sample data", () => {
    it("survives JSON, dates its events from now and has no sign-in yet", async () => {
        const subject = await build()

        const state = subject.googleSeed(new Date("2026-03-01T00:00:00.000Z"))

        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
        expect(state.calendars[0]?.events.map((event) => [event.start, event.end])).toEqual([
            ["2026-03-02T00:00:00.000Z", "2026-03-02T01:00:00.000Z"],
            ["2026-03-03T00:00:00.000Z", "2026-03-03T01:00:00.000Z"],
        ])
        expect([state.grants, state.tokens, state.codes, state.channels, state.changes]).toEqual([[], [], [], [], []])
    })

    it("links every file to a folder that is there and every sheet to its file", async () => {
        const subject = await build()

        const state = subject.googleSeed(new Date("2026-03-01T00:00:00.000Z"))

        const ids = state.files.map((file) => file.id)
        expect(state.files.filter((file) => file.parentId !== null && !ids.includes(file.parentId))).toEqual([])
        expect(state.spreadsheets.map((sheet) => sheet.id)).toEqual(["1Pbookings"])
        expect(ids).toContain("1Pbookings")
        expect(state.spreadsheets[0]?.tabs[0]?.rows[1]?.[0]).toBe("2026-03-02")
    })

    it("has one shop with reviews of every kind an app has to show, each at its own time and all in the past", async () => {
        const subject = await build()

        const state = subject.googleSeed(new Date("2026-03-01T00:00:00.000Z"))

        const reviews = state.locations.flatMap((location) => location.reviews)
        expect(state.locations.map((location) => location.profileId)).toEqual(["p-an"])
        expect(reviews.map((review) => review.stars)).toEqual([5, 4, 1, 3, 2])
        expect(reviews.filter((review) => review.reply !== null).map((review) => review.stars)).toEqual([5, 1])
        expect(reviews.filter((review) => review.comment === "").map((review) => review.stars)).toEqual([4])
        expect(reviews.filter((review) => review.isAnonymous).map((review) => review.displayName)).toEqual([""])
        expect(new Set(reviews.map((review) => review.updated)).size).toBe(5)
        expect(reviews.every((review) => review.updated < "2026-03-01T00:00:00.000Z")).toBe(true)
        expect(reviews.every((review) => /^[A-Za-z0-9_-]+$/.test(review.id))).toBe(true)
    })
})
