import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.command.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

afterEach(stopSimulations)

describe("the menu of commands", () => {
    it("keeps a list for each audience and language", async () => {
        const { sim, bot, chat_id } = await build()
        const commands = [{ command: "menu", description: "Xem thuc don" }]
        const scope = { type: "chat", chat_id }
        await bot.call("setMyCommands", { commands, scope, language_code: "vi" })

        expect((await bot.call("getMyCommands", { scope, language_code: "vi" })).json).toEqual({
            ok: true,
            result: commands,
        })
        expect((await bot.call("getMyCommands")).json).toEqual({ ok: true, result: [] })
        expect(valueAt(sampleBot(sim), "commands")).toEqual([{ scope: `chat:${chat_id}`, language: "vi", commands }])
        await bot.call("setMyCommands", { commands: [], scope, language_code: "vi" })
        expect(valueAt(sampleBot(sim), "commands")).toEqual([])
        await sim.close()
    })

    it.each([
        ["a wrong name", { commands: [{ command: "Thuc don", description: "a" }] }],
        ["no description", { commands: [{ command: "menu", description: "" }] }],
        ["too many", { commands: Array.from({ length: 101 }, () => ({ command: "a", description: "a" })) }],
        ["an unknown scope", { commands: [], scope: { type: "friends" } }],
        ["an unknown chat", { commands: [], scope: { type: "chat", chat_id: 1 } }],
        ["a wrong language", { commands: [], language_code: "vietnamese" }],
    ])("refuses %s", async (_name, body) => {
        const { sim, bot } = await build()

        expect((await bot.call("setMyCommands", body)).status).toBe(400)
        await sim.close()
    })
})
