import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { googleSignedIn } from "@tests/fixtures/builders/google.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { valueAt } from "@tests/fixtures/builders/telegram.builder"
import { businessAccountOf } from "./google-business.policy"
import { GOOGLE_SCENARIOS } from "./google-scenario.templates"

const SUBJECT: unique symbol = Symbol("google.scenario.policy")
const MANAGE = "https://www.googleapis.com/auth/business.manage"
const REVIEWS = `/v4/accounts/${businessAccountOf("p-an")}/locations/10000000000000000001/reviews`
const HEADERS = { authorization: "Bearer ya29.an" }

/** The stories, resolved through a testing module, on a stage with Google where An allowed an app these scopes. */
const build = async (scopes: ReadonlyArray<string>) => {
    const vendor = googleSignedIn(scopes)
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...storyProviders([vendor], [GOOGLE_SCENARIOS])],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof vendor>(SUBJECT)])
}

/** The app reads the newest review and replies when it has no reply yet; answers the stars it replied to. */
const readAndReply = async (story: StoryStage): Promise<unknown> => {
    const { json } = (await story.at("google")?.call("GET", REVIEWS, { headers: HEADERS })) ?? {}
    const review = valueAt(json, "reviews", 0)
    if (valueAt(review, "reviewer", "isAnonymous") === true || valueAt(review, "reviewReply") !== undefined) return null
    const path = `${REVIEWS}/${String(valueAt(review, "reviewId"))}/reply`
    await story.at("google")?.call("PUT", path, { headers: HEADERS, json: { comment: "Thanks" } })
    return valueAt(review, "starRating")
}

const told = [
    ["google-praise", "FIVE"],
    ["google-complaint", "ONE"],
    ["google-stars", "THREE"],
] as const

afterEach(stopSimulations)

describe("the stories at Google", () => {
    it.each(told)("%s: an app that reads the reviews replies, and no webhook is sent", async (id, stars) => {
        const story = await build([MANAGE])
        const answered: Array<unknown> = []

        const run = await story.play(id, {}, async ({ steps }) => {
            if (steps[1]?.stage === "running") answered.push(await readAndReply(story))
        })

        expect(answered.filter((each) => each !== null)).toEqual([stars])
        expect(new Set(run.steps.map(({ stage }) => stage))).toEqual(new Set(["done"]))
        await expect(story.heard()).resolves.toEqual([])
        await story.close()
    })

    it.each(told)("%s: played again, there is a review the app has not answered yet", async (id, stars) => {
        const story = await build([MANAGE])
        const answered: Array<unknown> = []
        const play = () =>
            story.play(id, {}, async ({ steps }) => {
                if (steps[1]?.stage === "running") answered.push(await readAndReply(story))
            })

        await play()
        const run = await play()

        expect(answered.filter((each) => each !== null)).toEqual([stars, stars])
        expect(run.steps[1]).toMatchObject({ stage: "done" })
        await story.close()
    })

    it.each(told)("%s: an app that never reads is waited for, and the story goes on", async (id) => {
        const story = await build([MANAGE])

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps[1]).toMatchObject({ stage: "missed", reason: "no-answer" })
        await story.close()
    })

    it.each(told)("%s: without an app a sample reply stands under the review", async (id) => {
        const story = await build([])

        const run = await story.play(id)

        expect(run.steps[1]).toMatchObject({ stage: "unconnected", reason: "sample" })
        await story.close()
    })

    it("google-complaint: the customer turns the same review from one star into four", async () => {
        const story = await build([])

        await story.play("google-complaint")

        const reviews = valueAt(story.at("google")?.state, "locations", 0, "reviews")
        const ofDung = Array.isArray(reviews) ? reviews.filter((one) => valueAt(one, "profileId") === "p-dung") : []
        expect(ofDung.map((one) => valueAt(one, "stars"))).toEqual([4])
        await story.close()
    })
})
