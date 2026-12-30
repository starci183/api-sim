import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { DYNAMICS365_SCENARIOS } from "./dynamics365-scenario.templates"
import { DYNAMICS365_VENDOR } from "./dynamics365-vendor.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Dynamics alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => DYNAMICS365_VENDOR },
            ...storyProviders([DYNAMICS365_VENDOR], [DYNAMICS365_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof DYNAMICS365_VENDOR>(SUBJECT)])
}

/** The message and the table of each webhook the app got. */
const told = async (story: StoryStage): Promise<Array<string>> =>
    (await story.heard()).map((body) => `${String(body.MessageName)} ${String(body.PrimaryEntityName)}`)

const stories = [
    [
        "dynamics365-won",
        [
            "Create lead",
            "Create account",
            "Create contact",
            "Create opportunity",
            "Update lead",
            "Update opportunity",
            "Update opportunity",
            "Win opportunity",
        ],
    ],
    [
        "dynamics365-lost",
        [
            "Create lead",
            "Update lead",
            "Create account",
            "Create contact",
            "Create opportunity",
            "Update lead",
            "Update opportunity",
            "Lose opportunity",
        ],
    ],
    ["dynamics365-contact", ["Update contact"]],
] as const

afterEach(stopSimulations)

describe("the stories at Dynamics 365", () => {
    it.each(stories)("%s: an app that takes the webhooks gets them in order", async (id, expected) => {
        const story = await build()

        const run = await story.play(id)

        await expect(told(story)).resolves.toEqual(expected)
        expect(run.stage).toBe("finished")
        await story.close()
    })

    it.each(stories)("%s: without an app it plays to its end and says that none is there", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        expect(new Set(run.steps.map(({ stage }) => stage))).toEqual(new Set(["done", "unconnected"]))
        await story.close()
    })

    it.each(stories)(
        "%s: an app that answers 500 is said to have failed, and the story goes on",
        async (id, expected) => {
            const story = await build()
            story.breakApp()

            const run = await story.play(id)

            await expect(told(story)).resolves.toEqual(expected)
            expect(run.stage).toBe("finished")
            expect(run.steps.some(({ reason }) => reason === "app-error")).toBe(true)
            await story.close()
        },
    )
})
