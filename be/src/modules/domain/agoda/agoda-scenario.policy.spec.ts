import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_THREAD, agodaSignIn } from "@tests/fixtures/builders/agoda.builder"
import { openStory, storyProviders, type StoryApp, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { isRecord } from "@modules/platform/primitives"
import { AGODA_SCENARIOS } from "./agoda-scenario.templates"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Agoda alone and an address for booking notes. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => AGODA_VENDOR },
            ...storyProviders([AGODA_VENDOR], [AGODA_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, [moduleRef.get<typeof AGODA_VENDOR>(SUBJECT)])
    const agoda = story.at("agoda")
    await agoda?.configure({ bookingHintUrl: `${agoda.webhookUrl}/hint` })
    return story
}

/** The smallest app there is: whoever writes gets one line back. */
const answering: StoryApp = async ({ payload }, at) => {
    const agoda = at("agoda")
    const conversation = isRecord(payload) ? payload.conversation : null
    if (!agoda || !isRecord(conversation)) return
    const headers = await agodaSignIn(agoda)
    await agoda.call("POST", AGODA_THREAD.replace("700100200", String(conversation.conversation_id)), {
        headers,
        json: { message: { content: "Hello" } },
    })
}

/** The message notices the app heard, by their words. */
const guestLines = async (story: StoryStage): Promise<number> =>
    (await story.heard()).filter(({ payload }) => isRecord(payload) && typeof payload.content === "string").length

const told = [
    ["agoda-late-arrival", 2],
    ["agoda-new-booking", 1],
    ["agoda-cancel", 1],
] as const

afterEach(stopSimulations)

describe("the stories at Agoda", () => {
    it.each(told)("%s: an app that answers gets the messages, and every step happens", async (id, messages) => {
        const story = await build()
        story.connect(answering)

        const run = await story.play(id)

        await expect(guestLines(story)).resolves.toBe(messages)
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app it plays to its end and nothing is missed", async (id) => {
        const story = await build()
        await story.disconnect()
        await story.at("agoda")?.configure({ bookingHintUrl: "" })

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is said to have failed, and the story goes on", async (id) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ reason }) => reason === "app-error").length).toBeGreaterThan(0)
        await story.close()
    })
})
