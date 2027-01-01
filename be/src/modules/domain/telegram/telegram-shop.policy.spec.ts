import { Test } from "@nestjs/testing"
import { ControlWorldService, SimulationStoreService } from "@modules/platform/simulation"
import { pngBytes, pngUrl, twoShops } from "@tests/fixtures/builders/world.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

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

afterEach(stopSimulations)

describe("a bot for each shop", () => {
    it("is found by its token, with a number, a name and chats of its own", async () => {
        const { sim, other, bot, second } = await build()
        const before = JSON.stringify(sim.state)

        const names = [(await bot.call("getMe")).json, (await second.call("getMe")).json]
        const isRefused = (await second.call("sendMessage", { chat_id: sampleChatId(sim), text: "a" })).status

        expect(names.map((json) => valueAt(json, "result", "first_name"))).toEqual([
            expect.stringMatching(/./),
            "Second",
        ])
        expect(valueAt(names[0], "result", "id")).not.toBe(valueAt(names[1], "result", "id"))
        expect(other.settings.values.botToken).toMatch(/^7\d{9}:AAsim_[0-9a-f]{29}$/)
        expect(isRefused).toBe(400)
        expect(JSON.stringify(sim.state)).toBe(before)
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

/** Loads two shops of which the first talked with a person at Telegram: a text, then a picture of the shop. */
const loadOldChat = async (world: ControlWorldService): Promise<void> => {
    const file = twoShops()
    const messages = [
        { from: "customer" as const, text: "ALPHA question", at: "-3h" },
        { from: "shop" as const, picture: "blue", at: "-2h" },
    ]
    const conversations = [{ on: "telegram" as const, person: "p-an", messages }]
    await world.load({
        ...file,
        shops: file.shops.map((shop, index) => (index === 0 ? { ...shop, conversations } : shop)),
    })
}

describe("a shop's bot and a world file", () => {
    it("starts with the old chats of the file, goes on numbering after them, and tells them again", async () => {
        const { sim, world } = await build()
        await loadOldChat(world)
        const chats = structuredClone(valueAt(sampleBot(sim), "chats"))
        const chat_id = sampleChatId(sim)
        const sent = await telegramBot(sim).call("sendMessage", { chat_id, text: "ALPHA answer" })
        await sim.act("messages", { profileId: "p-an", text: "", image: true })
        const again = await world.file(OPERATOR)

        expect(chats).toMatchObject([{ type: "private", profileId: "p-an", messages: [{ id: "1" }, { id: "2" }] }])
        expect(sent.json).toMatchObject({ result: { message_id: 3 } })
        const told = valueAt(again.shops[0]?.conversations, 0)
        expect(told).toMatchObject({
            on: "telegram",
            person: "p-an",
            messages: [
                { from: "customer", text: "ALPHA question" },
                { from: "shop" },
                { from: "shop", text: "ALPHA answer" },
                { from: "customer" },
            ],
        })
        const pictures = [1, 3].map((index) => again.pictures?.[String(valueAt(told, "messages", index, "picture"))])
        expect(pictures[0]).toBe(pngUrl([20, 90, 160]))
        expect(pictures[1]).toMatch(/^data:image\/png;base64,/)
        await sim.close()
    })

    it("lets the bot fetch an old picture and send it again, to the bot alone", async () => {
        const { sim, world } = await build()
        await loadOldChat(world)
        const bot = telegramBot(sim)
        const chat_id = sampleChatId(sim)
        const file_id = valueAt(sampleBot(sim), "chats", 0, "messages", 1, "photo", "fileId")

        const file = await bot.call("getFile", { file_id })
        const path = String(valueAt(file.json, "result", "file_path"))
        const bytes = await sim.call("GET", `/file${bot.path(path)}`)
        const again = await bot.call("sendPhoto", { chat_id, photo: file_id, caption: "ALPHA picture" })
        const asDocument = await bot.call("sendDocument", { chat_id, document: file_id })

        expect(file.json).toMatchObject({ ok: true, result: { file_id, file_path: "photos/sim_tgf_old_2.jpg" } })
        expect(bytes.status).toBe(200)
        expect(bytes.text).toBe(pngBytes().toString("utf8"))
        expect(valueAt(again.json, "result", "photo", 0, "file_id")).toBe(file_id)
        expect(asDocument.status).toBe(400)
        expect((await sim.call("GET", `/file${bot.path("photos/sim_tgf_old_9.jpg")}`)).status).toBe(404)
        expect((await sim.call("GET", `/file/bot7000000001:wrong/${path}`)).status).toBe(401)
        await sim.close()
    })
})
