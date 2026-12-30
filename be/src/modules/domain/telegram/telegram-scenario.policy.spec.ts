import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryApp, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { sampleBot, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import type { SimulationHarness } from "@tests/fixtures/builders/simulation-harness.builder"
import { TELEGRAM_SCENARIOS } from "./telegram-scenario.templates"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Telegram alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR },
            ...storyProviders([TELEGRAM_VENDOR], [TELEGRAM_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT)])
}

const eventOf = (update: unknown): string => {
    const status = valueAt(update, "my_chat_member", "new_chat_member", "status")
    if (typeof status === "string") return status
    if (valueAt(update, "callback_query") !== undefined) return "press"
    return valueAt(update, "message", "text") === "/start" ? "/start" : "text"
}

/** What the customer did, as the app heard of it. */
const customerEvents = async (story: StoryStage): Promise<Array<string>> =>
    (await story.heard()).map((update) => eventOf(update))

/** What the bot does with an update: it answers a press, and anybody who writes with a message that has a button. */
const work = async (update: unknown, sim: SimulationHarness | undefined): Promise<void> => {
    const method = (name: string) => `/bot${sim?.settings.values.botToken ?? ""}/${name}`
    const press = valueAt(update, "callback_query", "id")
    if (press !== undefined) {
        await sim?.call("POST", method("answerCallbackQuery"), { json: { callback_query_id: press } })
        return
    }
    const chat_id = valueAt(update, "message", "chat", "id")
    if (chat_id === undefined) return
    const reply_markup = { inline_keyboard: [[{ text: "Yes", callback_data: "yes" }]] }
    await sim?.call("POST", method("sendMessage"), { json: { chat_id, text: "Hello", reply_markup } })
}

const answering: StoryApp = (update, at) => work(update, at("telegram"))

const told = [
    ["telegram-booking", ["/start", "text", "text"]],
    ["telegram-buttons", ["text", "press"]],
    ["telegram-block", ["/start", "kicked", "member", "text"]],
] as const

afterEach(stopSimulations)

describe("the stories at Telegram", () => {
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

        await expect(story.heard()).resolves.toEqual([])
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

    it("telegram-booking: an app that asks with getUpdates is an app too", async () => {
        const story = await build()
        const sim = story.at("telegram")
        const bot = sim && telegramBot(sim)
        await bot?.call("deleteWebhook")
        let offset = 0
        const poll = async () => {
            const { json } = (await bot?.call("getUpdates", { offset, timeout: 50 })) ?? {}
            const update = valueAt(json, "result", 0)
            if (update === undefined) return
            offset = Number(valueAt(update, "update_id")) + 1
            await work(update, sim)
        }
        let asking = poll()
        await bot?.listening()

        const run = await story.play("telegram-booking", {}, async () => {
            if (sim && valueAt(sampleBot(sim), "pollId") !== null) return
            await asking
            asking = poll()
            await bot?.listening()
        })

        // Setting a webhook ends the poll that is still open.
        await bot?.call("setWebhook", { url: sim?.webhookUrl })
        await asking
        expect(new Set(run.steps.map(({ stage }) => stage))).toEqual(new Set(["done"]))
        await expect(story.heard()).resolves.toEqual([])
        await story.close()
    })
})
