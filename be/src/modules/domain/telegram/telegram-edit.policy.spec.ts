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
import { TELEGRAM_MESSAGES } from "./messages/telegram.messages"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.edit.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

const messageAt = (state: unknown, place: number): unknown => valueAt(state, "chats", 0, "messages", place)

afterEach(stopSimulations)

describe("changing what was sent", () => {
    it("edits the text, and without a keyboard the buttons go away", async () => {
        const { sim, bot, chat_id } = await build()

        const edited = await bot.call("editMessageText", {
            chat_id,
            message_id: 2,
            text: "Ban chon *thuc don*",
            parse_mode: "Markdown",
        })

        expect(edited.json).toMatchObject({
            result: { message_id: 2, edit_date: 1_768_446_000, entities: [{ type: "bold", offset: 9, length: 8 }] },
        })
        expect(valueAt(edited.json, "result", "reply_markup")).toBeUndefined()
        expect(messageAt(sampleBot(sim), 1)).toMatchObject({ buttons: [], editedAt: "2026-01-15T03:00:00.000Z" })
        await sim.close()
    })

    it("edits only the buttons", async () => {
        const { sim, bot, chat_id } = await build()
        const reply_markup = { inline_keyboard: [[{ text: "Trang mau", url: "https://example.test" }]] }

        await bot.call("editMessageReplyMarkup", { chat_id, message_id: 2, reply_markup })

        expect(messageAt(sampleBot(sim), 1)).toMatchObject({
            text: TELEGRAM_MESSAGES.vi["seed.hello"],
            buttons: [{ id: "2.0.0", kind: "url", value: "https://example.test" }],
        })
        await sim.close()
    })

    it("edits neither a person's message, nor one that is gone, nor the text of a picture", async () => {
        const { sim, bot, chat_id } = await build()
        await bot.call("sendPhoto", { chat_id, photo: "https://example.test/a.png" })
        const edit = async (message_id: number) =>
            (await bot.call("editMessageText", { chat_id, message_id, text: "x" })).status

        expect([await edit(1), await edit(99), await edit(4)]).toEqual([400, 400, 400])
        await sim.close()
    })

    it("deletes in a private chat what is younger than 48 hours, in a group only its own", async () => {
        const { sim, bot, chat_id } = await build()
        await bot.call("sendMessage", { chat_id: TELEGRAM_GROUP, text: "a" })
        const remove = async (chat: number | string, message_id: number) =>
            (await bot.call("deleteMessage", { chat_id: chat, message_id })).status

        expect([await remove(chat_id, 1), await remove(chat_id, 1)]).toEqual([200, 400])
        expect([await remove(TELEGRAM_GROUP, 3), await remove(TELEGRAM_GROUP, 4)]).toEqual([400, 200])
        await sim.forward(48 * 3_600_000)
        expect(await remove(chat_id, 2)).toBe(400)
        await sim.close()
    })

    it("answers a press with a notice or an alert", async () => {
        const { sim, bot } = await build()
        const { result } = await sim.act("press", { buttonId: "2.0.0" })
        const callback_query_id = valueAt(result, "callbackId")
        expect(valueAt(sampleBot(sim), "callbacks", 0, "answeredAt")).toBeNull()

        await bot.call("answerCallbackQuery", { callback_query_id, text: "Da nhan", show_alert: true })

        expect(valueAt(sampleBot(sim), "callbacks", 0)).toMatchObject({
            answeredAt: "2026-01-15T03:00:00.000Z",
            text: "Da nhan",
            isAlert: true,
        })
        expect((await bot.call("answerCallbackQuery", { callback_query_id: "1" })).status).toBe(400)
        const long = { callback_query_id, text: "a".repeat(201) }
        expect((await bot.call("answerCallbackQuery", long)).status).toBe(400)
        await sim.close()
    })
})
