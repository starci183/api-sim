import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.hook.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

afterEach(stopSimulations)

describe("setWebhook, deleteWebhook and getWebhookInfo", () => {
    it("points the updates to the address with the secret token, and hands over what waited", async () => {
        const { sim, bot } = await build()
        await bot.call("deleteWebhook")
        await sim.act("messages", { profileId: "p-an", text: "Cho day" })
        expect(sim.received).toEqual([])

        const set = await bot.call("setWebhook", {
            url: "http://127.0.0.1:9/telegram",
            secret_token: "only_for-tests",
            max_connections: 7,
            allowed_updates: ["message"],
        })

        expect(set.json).toEqual({ ok: true, result: true })
        expect(sim.settings.webhookUrl).toBe("http://127.0.0.1:9/telegram")
        expect(sim.received).toHaveLength(1)
        expect(sim.received[0]).toMatchObject({
            path: "/telegram",
            headers: { "x-telegram-bot-api-secret-token": "only_for-tests" },
        })
        expect((await bot.call("getWebhookInfo")).json).toEqual({
            ok: true,
            result: {
                url: "http://127.0.0.1:9/telegram",
                has_custom_certificate: false,
                pending_update_count: 0,
                max_connections: 7,
                allowed_updates: ["message"],
            },
        })
        await sim.close()
    })

    it("refuses an address the simulator may not call and a wrong secret token, and changes nothing", async () => {
        const { sim, bot } = await build()

        const address = await bot.call("setWebhook", { url: "https://api.telegram.org/x" })
        const secret = await bot.call("setWebhook", { url: "http://127.0.0.1:9/b", secret_token: "a b" })

        expect([address.status, secret.status]).toEqual([400, 400])
        expect(sim.settings.webhookUrl).toBe(sim.webhookUrl)
        await sim.close()
    })

    it("drops what waits when asked, and keeps it otherwise", async () => {
        const { sim, bot } = await build()
        await bot.call("deleteWebhook")
        await sim.act("messages", { profileId: "p-an", text: "Chao" })
        expect(valueAt((await bot.call("getWebhookInfo")).json, "result", "pending_update_count")).toBe(1)

        await bot.call("deleteWebhook")
        expect(valueAt((await bot.call("getWebhookInfo")).json, "result", "pending_update_count")).toBe(1)
        await bot.call("setWebhook", { url: "", drop_pending_updates: true })

        expect((await bot.call("getWebhookInfo")).json).toMatchObject({ result: { url: "", pending_update_count: 0 } })
        await sim.close()
    })

    it("stops the retries of the old address and gives the update to getUpdates", async () => {
        const { sim, bot } = await build()
        sim.reply(500)
        await sim.act("messages", { profileId: "p-an", text: "Chao" })

        await bot.call("deleteWebhook")
        await sim.forward(3_600_000)

        expect(sim.received).toHaveLength(1)
        expect(valueAt((await bot.call("getUpdates")).json, "result", 0, "message", "text")).toBe("Chao")
        await sim.close()
    })
})
