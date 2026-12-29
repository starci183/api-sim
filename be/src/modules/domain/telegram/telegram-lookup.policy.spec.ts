import { Test } from "@nestjs/testing"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import {
    sampleBot,
    sampleChatId,
    TELEGRAM_GROUP,
    telegramBot,
    valueAt,
} from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_MESSAGES } from "./messages/telegram.messages"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.lookup.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

describe("what the bot asks", () => {
    it("tells who it is and whether privacy mode is off", async () => {
        const { sim, bot } = await build()
        expect((await bot.call("getMe")).json).toMatchObject({
            result: { id: 7_000_000_001, is_bot: true, can_read_all_group_messages: false },
        })

        await sim.configure({ privacyMode: "false", botName: "Tiem Thu", botUsername: "tiem_thu_bot" })

        expect((await bot.call("getMe")).json).toMatchObject({
            result: { first_name: "Tiem Thu", username: "tiem_thu_bot", can_read_all_group_messages: true },
        })
        await sim.close()
    })

    it("tells of a chat", async () => {
        const { sim, bot, chat_id } = await build()

        expect((await bot.call("getChat", { chat_id })).json).toMatchObject({
            result: { id: chat_id, type: "private" },
        })
        expect((await bot.call("getChat", { chat_id: TELEGRAM_GROUP })).json).toMatchObject({
            result: { id: Number(TELEGRAM_GROUP), type: "group", title: TELEGRAM_MESSAGES.vi["seed.groupName"] },
        })
        expect((await bot.call("getChat", { chat_id: 1 })).status).toBe(400)
        await sim.close()
    })

    it("tells what somebody is in a chat", async () => {
        const { sim, bot, chat_id } = await build()
        const status = async (user_id: number, chat: number | string = TELEGRAM_GROUP) => {
            const { json } = await bot.call("getChatMember", { chat_id: chat, user_id })
            return valueAt(json, "result", "status")
        }
        await sim.act("messages", { profileId: "p-binh", text: "Chao" })
        const other = Number(valueAt(sampleBot(sim), "chats", 2, "id"))

        expect([await status(chat_id), await status(other), await status(7_000_000_001)]).toEqual([
            "creator",
            "member",
            "member",
        ])
        expect([await status(chat_id, chat_id), await status(other, chat_id), await status(5)]).toEqual([
            "member",
            "left",
            undefined,
        ])
        await sim.close()
    })

    it("gives a file and its bytes at the file address, to the bot alone", async () => {
        const { sim, bot, chat_id } = await build()
        const sent = await bot.call("sendDocument", { chat_id, document: "https://example.test/gia.txt" })
        const file_id = valueAt(sent.json, "result", "document", "file_id")

        const file = await bot.call("getFile", { file_id })
        const path = String(valueAt(file.json, "result", "file_path"))
        const bytes = await sim.call("GET", `/file${bot.path(path)}`)

        expect(path).toBe("documents/file_1.txt")
        expect(bytes.text).toBe(TELEGRAM_MESSAGES.vi["seed.linkedFile"])
        expect((await sim.call("GET", `/file/bot7000000001:wrong/${path}`)).status).toBe(401)
        expect((await sim.call("GET", `/file${bot.path("documents/none.txt")}`)).status).toBe(404)
        expect((await bot.call("getFile", { file_id: "x" })).status).toBe(400)
        await sim.close()
    })
})
