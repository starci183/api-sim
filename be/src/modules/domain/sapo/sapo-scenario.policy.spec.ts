import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders } from "@tests/fixtures/builders/story.builder"
import { SAPO_SCENARIOS } from "./sapo-scenario.templates"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.scenario.policy")

const HOOK = "http://127.0.0.1:9/hook"
const TOPICS = ["orders/create", "orders/paid", "orders/updated", "orders/cancelled", "orders/fulfilled"]

/** The stories on a stage with Sapo alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => SAPO_VENDOR },
            ...storyProviders([SAPO_VENDOR], [SAPO_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, [moduleRef.get<typeof SAPO_VENDOR>(SUBJECT)])
    // at Sapo an app hears only the topics it made a webhook for
    Object.assign(Object(story.at("sapo")?.state), {
        webhooks: TOPICS.map((topic, id) => ({ id, topic, address: HOOK, format: "json", owner: "private" })),
    })
    return story
}

const told = SAPO_SCENARIOS.scenarios.map(({ id }) => id)

afterEach(stopSimulations)

describe("the stories at Sapo", () => {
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
        Object.assign(Object(story.at("sapo")?.state), { webhooks: [] })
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
