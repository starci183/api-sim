import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import type { SimulationHarness } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryApp, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { isRecord } from "@modules/platform/primitives"
import { tripAuthorization } from "./trip-auth.policy"
import { TRIP_SCENARIOS } from "./trip-scenario.templates"
import { TRIP_VENDOR } from "./trip-vendor.policy"

const SUBJECT: unique symbol = Symbol("trip.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Trip.com alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => TRIP_VENDOR },
            ...storyProviders([TRIP_VENDOR], [TRIP_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof TRIP_VENDOR>(SUBJECT)])
}

/** What the app signs its calls to Trip.com with. */
const headersOf = ({ settings }: SimulationHarness) => {
    const { partnerCode = "", accountName = "", accountPassword = "" } = settings.values
    return { code: partnerCode, authorization: tripAuthorization(accountName, accountPassword) }
}

/** The smallest app there is: whoever writes gets one line back. */
const answering: StoryApp = async ({ chatGroup }, at) => {
    if (!isRecord(chatGroup)) return
    const sim = at("trip")
    if (!sim) return
    await sim.call("POST", "/static/im/v2/sendHotelInstantMessage", {
        headers: headersOf(sim),
        json: {
            languageCode: "en-US",
            chatGroup,
            sender: { accountName: "frontdesk.sim" },
            instantMessage: { type: 0, content: { text: "Hello" } },
        },
    })
}

/** What each webhook told: the kind of the booking message, or a chat message. */
const events = async (story: StoryStage): Promise<Array<string>> =>
    (await story.heard()).map(({ instantMessage, reservationType, cancellationReason }) => {
        if (instantMessage !== undefined) return "message"
        if (cancellationReason !== undefined) return "cancel"
        return String(reservationType)
    })

const told = [
    ["trip-book", ["new", "message"]],
    ["trip-change-dates", ["new", "HardModify"]],
    ["trip-cancel", ["new", "cancel"]],
    ["trip-resend", ["new", "new"]],
] as const

afterEach(stopSimulations)

describe("the stories at Trip.com", () => {
    it.each(told)("%s: an app that answers gets the events in order, and every step happens", async (id, expected) => {
        const story = await build()
        story.at("trip")?.reply(200, '{"status":"Reserved"}')
        story.connect(answering)

        const run = await story.play(id)

        await expect(events(story)).resolves.toEqual(expected)
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app nothing is sent, and the story comes to its end", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is told of it, and the story goes on", async (id, expected) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        expect(new Set(await events(story))).toEqual(new Set(expected))
        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ stage }) => stage === "missed").length).toBeGreaterThan(0)
        await story.close()
    })
})
