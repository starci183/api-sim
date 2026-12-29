import { Test } from "@nestjs/testing"
import { ControlWorldService, SimulationStoreService } from "@modules/platform/simulation"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.shop.policy")

/** Two shops on the simulation harness, each with its bot as its own app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    const other = await sim.openShop({ name: "Second" })
    return {
        sim,
        other,
        bot: telegramBot(sim),
        second: telegramBot(other),
        store: moduleRef.get(SimulationStoreService),
        world: moduleRef.get(ControlWorldService),
    }
}

const updates = (answer: unknown) => valueAt(answer, "result")

describe("a bot for each shop", () => {
    it("is found by its token, with a number, a name and chats of its own", async () => {
        const { sim, other, bot, second } = await build()
        const before = valueAt(sampleBot(sim), "chats", 0, "messages", "length")

        const names = [(await bot.call("getMe")).json, (await second.call("getMe")).json]
        const isRefused = (await second.call("sendMessage", { chat_id: sampleChatId(sim), text: "a" })).status

        expect(names.map((json) => valueAt(json, "result", "first_name"))).toEqual([
            expect.stringMatching(/./),
            "Second",
        ])
        expect(valueAt(names[0], "result", "id")).not.toBe(valueAt(names[1], "result", "id"))
        expect(other.settings.values.botToken).toMatch(/^7\d{9}:AAsim_[0-9a-f]{29}$/)
        expect(isRefused).toBe(400)
        expect(valueAt(sampleBot(sim), "chats", 0, "messages", "length")).toBe(before)
        await sim.close()
    })

    it("sends its updates to the address its own app set, with its own secret", async () => {
        const { sim, other, bot, second } = await build()
        await bot.call("setWebhook", { url: sim.webhookUrl, secret_token: "first" })
        await second.call("setWebhook", { url: other.webhookUrl, secret_token: "second" })

        await other.act("start", { profileId: "p-an" })

        const told = sim.received.map(({ path, headers }) => [path, headers["x-telegram-bot-api-secret-token"]])
        expect(told).toEqual([[new URL(other.webhookUrl).pathname, "second"]])
        await sim.close()
    })

    it("keeps its long poll open while another bot takes an update", async () => {
        const { sim, other, bot, second } = await build()
        await bot.call("deleteWebhook")
        await second.call("deleteWebhook")
        const first = bot.call("getUpdates", { timeout: 20 })
        const later = second.call("getUpdates", { timeout: 20 })
        await Promise.all([bot.listening(), second.listening()])

        await other.act("start", { profileId: "p-an" })
        const taken = updates((await later).json)
        const isWaiting = valueAt(sampleBot(sim), "pollId") !== null
        await sim.act("messages", { profileId: "p-an", text: "Hello" })

        expect(taken).toMatchObject([{ message: { text: "/start" } }])
        expect(isWaiting).toBe(true)
        expect(updates((await first).json)).toMatchObject([{ message: { text: "Hello" } }])
        await sim.close()
    })
})

describe("what a shop's bot leaves behind", () => {
    it("gives up only its own retries", async () => {
        const { sim, other, bot, second } = await build()
        sim.reply(500)
        await sim.act("messages", { profileId: "p-an", text: "Hello" })
        await other.act("start", { profileId: "p-an" })

        await second.call("deleteWebhook")

        expect((await other.view()).deliveries.map(({ state }) => state)).toEqual(["failed"])
        expect((await sim.view()).deliveries.map(({ state }) => state)).toEqual(["waiting"])
        expect((await bot.call("getWebhookInfo")).json).toMatchObject({ result: { pending_update_count: 1 } })
        await sim.close()
    })

    it("has lines of its own in the log, also for a method in its answer to a webhook", async () => {
        const { sim, other, second } = await build()
        const chat_id = 1
        sim.reply(200, JSON.stringify({ method: "sendMessage", chat_id, text: "a" }))
        await other.act("start", { profileId: "p-an" })
        await second.call("getMe")
        await sim.call("GET", "/bot123456:unknown/getMe")

        const lines = (await other.log()).filter(({ kind }) => kind === "api")

        expect(lines.map(({ target }) => target.split("/").at(-1))).toEqual(["sendMessage", "getMe"])
        expect((await sim.log()).some(({ target }) => target.includes("unknown"))).toBe(false)
        expect(JSON.stringify(await other.log())).not.toContain(other.settings.values.botToken)
        await sim.close()
    })

    it("shows a file at the port of the vendor without the token, whichever bot has it", async () => {
        const { sim, other } = await build()
        await other.act("start", { profileId: "p-an" })
        await other.act("messages", { profileId: "p-an", text: "a", image: true })

        const url = String(valueAt(sampleBot(other), "files", 0, "id"))

        expect((await sim.call("GET", `/files/${url}`)).status).toBe(200)
        expect((await sim.call("GET", "/files/none")).status).toBe(404)
        await sim.close()
    })

    it("keeps what setWebhook asked for over a reset", async () => {
        const { sim, bot, store } = await build()
        await bot.call("setWebhook", { url: sim.webhookUrl, allowed_updates: ["callback_query"], max_connections: 7 })

        store.reset({ vendor: "telegram" })

        expect((await bot.call("getWebhookInfo")).json).toMatchObject({
            result: { url: sim.webhookUrl, allowed_updates: ["callback_query"], max_connections: 7 },
        })
        await sim.close()
    })
})

describe("a shop's bot and a world file", () => {
    it("has the chats of a loaded file, numbers new messages after them and gives all back in a download", async () => {
        const { sim, world } = await build()
        const file = twoShops()
        const messages = ["one", "two", "three", "four"].map((text, index) => ({
            from: index % 2 === 0 ? ("customer" as const) : ("shop" as const),
            text,
            at: `-${9 - index}h`,
        }))
        const conversations = [
            {
                on: "telegram" as const,
                person: "p-an",
                messages: [...messages, { from: "customer" as const, text: "one", picture: "blue", at: "-5h" }],
            },
        ]
        await world.load({
            ...file,
            shops: file.shops.map((shop, index) => (index === 0 ? { ...shop, conversations } : shop)),
        })

        await sim.act("messages", { profileId: "p-an", text: "new" })
        const saved = await world.file()

        const chat = valueAt(sampleBot(sim), "chats", 0)
        expect(valueAt(chat, "messages", 5)).toMatchObject({ id: "6", text: "new" })
        expect(saved.shops.map((shop) => shop.conversations?.length)).toEqual([1, 0])
        const told = saved.shops[0]?.conversations?.[0]?.messages ?? []
        expect(told.map(({ from, text }) => `${from} ${text ?? ""}`)).toEqual([
            "customer one",
            "shop two",
            "customer three",
            "shop four",
            "customer one",
            "customer new",
        ])
        expect(saved.pictures?.[told[4]?.picture ?? ""]).toBe(file.pictures?.blue)
        await sim.close()
    })
})
