import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryApp, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { valueAt } from "@tests/fixtures/builders/telegram.builder"
import { META_SCENARIOS } from "./meta-scenario.templates"
import { META_VENDOR } from "./vendor.policy"

const SUBJECT: unique symbol = Symbol("meta.scenario.policy")
const PAGE = "100900000000001"

/** The stories, resolved through a testing module, on a stage with Meta alone and an app that follows the Page. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => META_VENDOR },
            ...storyProviders([META_VENDOR], [META_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, [moduleRef.get<typeof META_VENDOR>(SUBJECT)])
    // An app hears of a Page only after it subscribed the Page to what it wants.
    const sim = story.at("meta")
    await sim?.call("POST", `/${PAGE}/subscribed_apps`, {
        json: { access_token: sim.settings.values.pageToken, subscribed_fields: "messages,feed" },
    })
    return story
}

/** What a webhook tells: the comment with what happened to it, or the message a customer sent. */
const eventOf = (body: unknown): string => {
    const verb = valueAt(body, "entry", 0, "changes", 0, "value", "verb")
    if (typeof verb === "string") return `comment ${verb}`
    const message = valueAt(body, "entry", 0, "messaging", 0, "message")
    if (message === undefined || valueAt(message, "is_echo") === true) return ""
    return `${String(valueAt(body, "object"))} message`
}

/** What the customer did, as the app heard of it: a comment of the Page itself is left out. */
const customerEvents = async (story: StoryStage): Promise<Array<string>> => {
    return (await story.heard())
        .filter((body) => valueAt(body, "entry", 0, "changes", 0, "value", "from", "id") !== PAGE)
        .map((body) => eventOf(body))
        .filter((event) => event !== "")
}

/** The smallest app there is: a message gets a message, a question under a post a private one, a complaint a public one. */
const answering: StoryApp = async (body, at) => {
    const sim = at("meta")
    const access_token = sim?.settings.values.pageToken
    const comment = valueAt(body, "entry", 0, "changes", 0, "value")
    if (comment !== undefined) {
        if (valueAt(comment, "verb") !== "add" || valueAt(comment, "from", "id") === PAGE) return
        const id = String(valueAt(comment, "comment_id"))
        const isQuestion = String(valueAt(comment, "message")).endsWith("?")
        await (isQuestion
            ? sim?.call("POST", "/me/messages", {
                  json: { access_token, recipient: { comment_id: id }, message: { text: "Hello" } },
              })
            : sim?.call("POST", `/${id}/comments`, { json: { access_token, message: "Sorry" } }))
        return
    }
    if (!eventOf(body).endsWith("message")) return
    const recipient = { id: valueAt(body, "entry", 0, "messaging", 0, "sender", "id") }
    await sim?.call("POST", "/me/messages", { json: { access_token, recipient, message: { text: "Hello" } } })
}

const told = [
    ["meta-comment", ["comment add", "page message"]],
    ["meta-instagram", ["instagram message", "instagram message"]],
    ["meta-complaint", ["comment add", "comment edited"]],
] as const

afterEach(stopSimulations)

describe("the stories at Facebook and Instagram", () => {
    it("says that nothing was sent to an app that has not subscribed the Page", async () => {
        const story = await build()
        const sim = story.at("meta")
        await sim?.call("DELETE", `/${PAGE}/subscribed_apps`, { json: { access_token: sim.settings.values.pageToken } })

        const run = await story.play("meta-instagram")

        expect(run.steps[2]).toMatchObject({ stage: "missed", reason: "not-sent" })
        await story.close()
    })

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

    it.each(told)("%s: without an app the viewer sees samples, marked as such, and nothing is sent", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(customerEvents(story)).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ stage }) => stage === "missed")).toEqual([])
        expect(run.steps.some(({ reason }) => reason === "sample")).toBe(true)
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 stays silent, and the story goes on", async (id, expected) => {
        const story = await build()
        story.connect(answering)
        story.breakApp()

        const run = await story.play(id)

        expect(new Set(await customerEvents(story))).toEqual(new Set(expected))
        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ stage }) => stage === "missed").map(({ reason }) => reason)).toEqual(
            expect.arrayContaining(["app-error", "no-answer"]),
        )
        await story.close()
    })

    it("says on which screen of the phone each thing is seen", () => {
        const [comment, instagram, complaint] = META_SCENARIOS.scenarios.map(({ steps }) =>
            steps.flatMap(({ screen }) => screen ?? []),
        )
        expect(comment).toEqual(["facebook", "messenger", "messenger", "messenger"])
        expect(new Set(instagram)).toEqual(new Set(["instagram"]))
        expect(new Set(complaint)).toEqual(new Set(["facebook"]))
    })
})
