import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import {
    sampleBot,
    sampleChatId,
    TELEGRAM_GROUP,
    telegramBot,
    valueAt,
} from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.send.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

afterEach(stopSimulations)

describe("sending", () => {
    it("keeps a formatted text with its reply and its buttons, and answers the message", async () => {
        const { sim, bot, chat_id } = await build()

        const sent = await bot.call("sendMessage", {
            chat_id,
            text: "Moi ban <b>xem</b>",
            parse_mode: "HTML",
            reply_parameters: { message_id: 1 },
            reply_markup: { inline_keyboard: [[{ text: "Dat", callback_data: "dat", style: "primary" }]] },
        })

        expect(sent.json).toMatchObject({
            ok: true,
            result: {
                message_id: 4,
                from: { is_bot: true },
                chat: { id: chat_id, type: "private" },
                text: "Moi ban xem",
                entities: [{ type: "bold", offset: 8, length: 3 }],
                reply_to_message: { message_id: 1, text: "/start" },
                reply_markup: { inline_keyboard: [[{ text: "Dat", callback_data: "dat", style: "primary" }]] },
            },
        })
        expect(valueAt(sampleBot(sim), "chats", 0, "messages", -1)).toMatchObject({ id: "4", replyToId: "1" })
        await sim.close()
    })

    it("shows, uses up and removes a reply keyboard, and asks for a reply", async () => {
        const { sim, bot, chat_id } = await build()
        const keyboard = () => valueAt(sampleBot(sim), "chats", 0, "keyboard")
        const reply_markup = { keyboard: [["Co", { text: "Khong" }]], one_time_keyboard: true, resize_keyboard: true }
        await bot.call("sendMessage", { chat_id, text: "Chon", reply_markup })
        expect(keyboard()).toEqual({
            rows: [["Co", "Khong"]],
            isResized: true,
            isOneTime: true,
            isPersistent: false,
            placeholder: "",
        })
        await sim.act("messages", { profileId: "p-an", text: "Co" })
        expect(keyboard()).toBeNull()

        await bot.call("sendMessage", { chat_id, text: "Chon", reply_markup: { keyboard: [["Co"]] } })
        await bot.call("sendMessage", { chat_id, text: "Thoi", reply_markup: { remove_keyboard: true } })
        expect(keyboard()).toBeNull()

        await bot.call("sendMessage", { chat_id, text: "Ten ban?", reply_markup: { force_reply: true } })
        expect(valueAt(sampleBot(sim), "chats", 0, "forceReply")).toEqual({ messageId: "8", placeholder: "" })
        await sim.act("messages", { profileId: "p-an", text: "An", replyToId: "8" })
        expect(valueAt(sampleBot(sim), "chats", 0, "forceReply")).toBeNull()
        await sim.close()
    })
})

describe("a send that is refused", () => {
    it.each([
        ["no chat", { text: "a" }, 400],
        ["an unknown chat", { chat_id: 5, text: "a" }, 400],
        ["no text", { text: "  ", chat_id: "sample" }, 400],
        ["a long text", { text: "a".repeat(4097), chat_id: "sample" }, 400],
        ["broken HTML", { text: "<b>a", parse_mode: "HTML", chat_id: "sample" }, 400],
        ["an unknown parse mode", { text: "a", parse_mode: "BBCode", chat_id: "sample" }, 400],
        ["a reply to nothing", { text: "a", reply_parameters: { message_id: 99 }, chat_id: "sample" }, 400],
        [
            "long callback data",
            {
                text: "a",
                chat_id: "sample",
                reply_markup: { inline_keyboard: [[{ text: "a", callback_data: "€".repeat(22) }]] },
            },
            400,
        ],
        ["a markup of a wrong shape", { text: "a", reply_markup: { inline_keyboard: 1 }, chat_id: "sample" }, 400],
    ])("refuses %s", async (_name, body, status) => {
        const { sim, bot, chat_id } = await build()
        const given = "chat_id" in body && body.chat_id === "sample" ? { ...body, chat_id } : body

        const answer = await bot.call("sendMessage", given)

        expect(answer.json).toMatchObject({ ok: false, error_code: status })
        expect(valueAt(sampleBot(sim), "chats", 0, "messages", 2)).toBeUndefined()
        await sim.close()
    })

    it("sends without the reply when the app allows it", async () => {
        const { sim, bot, chat_id } = await build()

        const answer = await bot.call("sendMessage", {
            chat_id,
            text: "a",
            reply_parameters: { message_id: 99, allow_sending_without_reply: true },
        })

        expect(answer.status).toBe(200)
        await sim.close()
    })
})

describe("what a send may not do", () => {
    it("answers 403 to a person who blocks the bot and to a group it left", async () => {
        const { sim, bot, chat_id } = await build()
        await sim.act("block", { profileId: "p-an" })
        await sim.act("membership", { groupId: TELEGRAM_GROUP, profileId: "p-an", isMember: false })

        expect((await bot.call("sendMessage", { chat_id, text: "a" })).json).toMatchObject({ error_code: 403 })
        expect((await bot.call("sendMessage", { chat_id: TELEGRAM_GROUP, text: "a" })).status).toBe(403)
        await sim.close()
    })

    it("takes twenty messages a minute in a group, then answers 429 with the seconds to wait", async () => {
        const { sim, bot } = await build()
        const send = () => bot.call("sendMessage", { chat_id: TELEGRAM_GROUP, text: "a" })
        await Promise.all(Array.from({ length: 20 }, send))

        const refused = await send()

        expect(refused.json).toMatchObject({ ok: false, error_code: 429, parameters: { retry_after: 60 } })
        await sim.forward(60_000)
        expect((await send()).status).toBe(200)
        await sim.close()
    })
})

describe("files and chat actions", () => {
    it("sends a picture by address without calling it, again by its file_id, and a file", async () => {
        const { sim, bot, chat_id } = await build()

        const linked = await bot.call("sendPhoto", { chat_id, photo: "https://example.test/a.png", caption: "Mon moi" })
        const fileId = valueAt(linked.json, "result", "photo", 0, "file_id")
        const again = await bot.call("sendPhoto", { chat_id, photo: fileId })
        const file = await bot.call("sendDocument", { chat_id, document: "https://example.test/gia.txt" })

        expect(linked.json).toMatchObject({ result: { caption: "Mon moi", photo: [{ width: 320, height: 240 }] } })
        expect(valueAt(again.json, "result", "photo", 0, "file_id")).toBe(fileId)
        expect(file.json).toMatchObject({ result: { document: { file_name: "gia.txt", mime_type: "text/plain" } } })
        expect((await bot.call("sendDocument", { chat_id, document: fileId })).status).toBe(400)
        expect((await bot.call("sendPhoto", { chat_id, photo: "nothing" })).status).toBe(400)
        const url = String(valueAt(sampleBot(sim), "chats", 0, "messages", 2, "photo", "url"))
        const shown = await sim.call("GET", new URL(url).pathname)
        expect([shown.status, shown.headers["content-type"]]).toEqual([200, "image/png"])
        await sim.close()
    })

    it("shows what the bot is doing for five seconds or until its message", async () => {
        const { sim, bot, chat_id } = await build()
        const action = () => valueAt(sampleBot(sim), "chats", 0, "chatAction")

        await bot.call("sendChatAction", { chat_id, action: "typing" })
        expect(action()).toEqual({ action: "typing", until: "2026-01-15T03:00:05.000Z" })
        await bot.call("sendMessage", { chat_id, text: "a" })

        expect(action()).toBeNull()
        expect((await bot.call("sendChatAction", { chat_id, action: "dancing" })).status).toBe(400)
        await sim.close()
    })
})
