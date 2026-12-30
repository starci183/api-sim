import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders } from "@tests/fixtures/builders/story.builder"
import { HARAVAN_SCENARIOS } from "./haravan-scenario.templates"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.scenario.policy")

/** The stories on a stage with Haravan alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => HARAVAN_VENDOR },
            ...storyProviders([HARAVAN_VENDOR], [HARAVAN_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, [moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT)])
    return story
}

const told = HARAVAN_SCENARIOS.scenarios.map(({ id }) => id)

afterEach(stopSimulations)

describe("the stories at Haravan", () => {
    it.each(told)("%s: an app that answers takes every webhook, and every step happens", async (id) => {
        const story = await build()

        const run = await story.play(id)

        expect((await story.heard()).length).toBeGreaterThan(0)
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app the story still plays", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ stage }) => stage === "missed")).toEqual([])
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is noted, and the story goes on", async (id) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ stage }) => stage === "missed").map(({ reason }) => reason)).toContain("app-error")
        await story.close()
    })
})
