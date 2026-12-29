import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.poll.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

const ids = (json: unknown): Array<unknown> =>
    [0, 1, 2].map((place) => valueAt(json, "result", place, "update_id")).filter((id) => id !== undefined)

afterEach(stopSimulations)

describe("getUpdates", () => {
    it("is refused while a webhook is set", async () => {
        const { sim, bot } = await build()

        expect((await bot.call("getUpdates")).json).toMatchObject({ ok: false, error_code: 409 })
        await sim.close()
    })

    it("gives the same updates again until an offset confirms them", async () => {
        const { sim, bot } = await build()
        await bot.call("deleteWebhook")
        for (const text of ["Mot", "Hai", "Ba"]) void sim.act("messages", { profileId: "p-an", text })
        const [first, second, third] = ids((await bot.call("getUpdates")).json)

        expect(ids((await bot.call("getUpdates", { limit: 2 })).json)).toEqual([first, second])
        expect(ids((await bot.call("getUpdates", { offset: Number(second) })).json)).toEqual([second, third])
        expect(ids((await bot.call("getUpdates", { offset: -1 })).json)).toEqual([third])
        expect(ids((await bot.call("getUpdates")).json)).toEqual([third])
        expect(ids((await bot.call("getUpdates", { offset: Number(third) + 1 })).json)).toEqual([])
        await sim.close()
    })

    it("waits for an update as long as the app asked, and ends empty when none comes", async () => {
        const { sim, bot } = await build()
        await bot.call("deleteWebhook")
        const open = bot.call("getUpdates", { timeout: 30 })
        await bot.listening()

        const { result } = await sim.act("messages", { profileId: "p-an", text: "Chao" })

        expect(result).toMatchObject({ skipped: "queued" })
        const answer = await open
        expect(valueAt(answer.json, "result", 0, "message", "text")).toBe("Chao")
        expect(valueAt(sampleBot(sim), "pollId")).toBeNull()
        const next = Number(valueAt(answer.json, "result", 0, "update_id")) + 1
        expect((await bot.call("getUpdates", { timeout: 1, offset: next })).json).toEqual({ ok: true, result: [] })
        await sim.close()
    })

    it("ends an open poll when a webhook is set", async () => {
        const { sim, bot } = await build()
        await bot.call("deleteWebhook")
        const open = bot.call("getUpdates", { timeout: 30 })
        await bot.listening()

        await bot.call("setWebhook", { url: sim.webhookUrl })

        expect((await open).status).toBe(409)
        await sim.close()
    })

    it("keeps the kinds the app names, and an update for a day", async () => {
        const { sim, bot } = await build()
        await bot.call("deleteWebhook")
        await bot.call("getUpdates", { allowed_updates: ["callback_query"] })
        expect(await sim.act("messages", { profileId: "p-an", text: "Chao" })).toMatchObject({
            deliveryIds: [],
            result: { skipped: "filtered" },
        })
        await sim.act("press", { buttonId: "2.0.0" })

        const { json } = await bot.call("getUpdates")
        expect(valueAt(json, "result", 0, "callback_query", "data")).toBe("menu")
        expect(valueAt(json, "result", 1)).toBeUndefined()
        await sim.forward(24 * 3_600_000)
        expect(valueAt((await bot.call("getUpdates")).json, "result")).toEqual([])
        await sim.close()
    })
})
