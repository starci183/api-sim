import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryApp, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { isRecord } from "@modules/platform/primitives"
import { ZALO_SCENARIOS } from "./zalo-scenario.templates"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Zalo alone and a living access token. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => ZALO_VENDOR },
            ...storyProviders([ZALO_VENDOR], [ZALO_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, [moduleRef.get<typeof ZALO_VENDOR>(SUBJECT)])
    Object.assign(Object(story.at("zalo")?.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-03-01T00:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return story
}

/** The smallest app there is: whoever writes or follows gets one line back. */
const answering: StoryApp = async ({ event_name: name, sender, follower }, at) => {
    if (!String(name).startsWith("user_send") && name !== "follow") return
    // A message names its sender, a new follower stands apart.
    const person = isRecord(sender) ? sender : follower
    await at("zalo")?.call("POST", "/v3.0/oa/message/cs", {
        headers: { access_token: "access-a" },
        json: { recipient: { user_id: isRecord(person) ? person.id : "" }, message: { text: "Hello" } },
    })
}

/** What the customer did, as the app heard of it. */
const customerEvents = async (story: StoryStage): Promise<Array<string>> =>
    (await story.heard())
        .map(({ event_name: name }) => String(name))
        .filter((name) => !name.startsWith("oa_") && name !== "user_seen_message")

const told = [
    ["zalo-order", ["user_send_text", "user_send_text", "user_send_text"]],
    ["zalo-photo", ["user_send_text", "user_send_image", "user_send_text"]],
    ["zalo-follow", ["follow", "user_send_text"]],
    ["zalo-after-hours", ["user_send_text", "user_send_text"]],
] as const

afterEach(stopSimulations)

describe("the stories at Zalo", () => {
    it.each(told)("%s: an app that answers gets the events in order, and every step happens", async (id, expected) => {
        const story = await build()
        story.connect(answering)

        const run = await story.play(id)

        await expect(customerEvents(story)).resolves.toEqual(expected)
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app the customer reads sample answers, marked as such", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        const samples = run.steps.filter(({ reason }) => reason === "sample")
        expect(samples.length).toBeGreaterThan(0)
        expect(new Set(samples.map(({ stage }) => stage))).toEqual(new Set(["unconnected"]))
        expect(run.steps.filter(({ stage }) => stage === "missed")).toEqual([])
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 stays silent, and the story goes on", async (id, expected) => {
        const story = await build()
        story.connect(answering)
        story.breakApp()

        const run = await story.play(id)

        expect(new Set(await customerEvents(story))).toEqual(new Set(expected))
        expect(run.stage).toBe("finished")
        expect(new Set(run.steps.filter(({ stage }) => stage === "missed").map(({ reason }) => reason))).toEqual(
            new Set(["app-error", "no-answer"]),
        )
        await story.close()
    })
})
