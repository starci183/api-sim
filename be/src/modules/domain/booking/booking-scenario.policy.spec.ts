import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { pollingApp } from "@tests/fixtures/builders/booking.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { BOOKING_SCENARIOS } from "./booking-scenario.templates"
import { BOOKING_VENDOR } from "./booking-vendor.policy"

const SUBJECT: unique symbol = Symbol("booking.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Booking.com alone and `basic` notifications. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => BOOKING_VENDOR },
            ...storyProviders([BOOKING_VENDOR], [BOOKING_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, [moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT)])
    await story.at("booking")?.configure({ notificationAuth: "basic" })
    return story
}

/** How many notifications of a guest's message the app heard. */
const notices = async (story: StoryStage): Promise<number> => (await story.heard()).length

const told = [
    ["booking-new", 0],
    ["booking-dates", 0],
    ["booking-cancel", 0],
    ["booking-stay", 1],
] as const

afterEach(stopSimulations)

describe("the stories at Booking.com", () => {
    it.each(told)("%s: an app that polls and answers makes every step happen", async (id, messages) => {
        const story = await build()

        const run = await story.play(id, {}, pollingApp(story))

        await expect(notices(story)).resolves.toBe(messages)
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app it plays to its end and nothing is missed", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        // With nothing replying to the review there is no reply to approve.
        expect(run.steps.filter(({ stage }) => stage === "missed").map(({ reason }) => reason)).toEqual(
            id === "booking-stay" ? ["nothing-there"] : [],
        )
        await story.close()
    })

    it.each(told)("%s: an app that is broken is said to have missed, and the story goes on", async (id, messages) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        await expect(notices(story)).resolves.toBeGreaterThanOrEqual(messages)
        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ reason }) => reason === "no-answer").length).toBeGreaterThan(0)
        await story.close()
    })
})
