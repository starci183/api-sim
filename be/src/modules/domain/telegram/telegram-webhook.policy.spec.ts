import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.webhook.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

afterEach(stopSimulations)

describe("the webhook of Telegram", () => {
    it("sends the update as JSON, without a secret header when none is set", async () => {
        const { sim } = await build()

        await sim.act("messages", { profileId: "p-an", text: "Chao" })

        expect(sim.received[0]?.headers["content-type"]).toContain("application/json")
        expect(sim.received[0]?.headers).not.toHaveProperty("x-telegram-bot-api-secret-token")
        expect(sim.received[0]?.body).toContain('"text":"Chao"')
        await sim.close()
    })

    it("sends again until the app answers 2xx, and says in getWebhookInfo what went wrong", async () => {
        const { sim, bot } = await build()
        sim.reply(503)
        await sim.act("messages", { profileId: "p-an", text: "Chao" })

        const info = await bot.call("getWebhookInfo")
        expect(info.json).toMatchObject({
            result: {
                pending_update_count: 1,
                last_error_date: 1_768_446_000,
                last_error_message: "The webhook answered 503",
            },
        })
        sim.reply(204)
        await sim.forward(10_000)

        expect(sim.received).toHaveLength(2)
        expect(sim.received[1]?.body).toBe(sim.received[0]?.body)
        expect(valueAt(sampleBot(sim), "updates")).toEqual([])
        await sim.close()
    })

    it("gives an update up after the last retry", async () => {
        const { sim } = await build()
        sim.reply(500)
        await sim.act("messages", { profileId: "p-an", text: "Chao" })
        const waits = TELEGRAM_VENDOR.webhook?.retryDelaysMs ?? []

        await waits.reduce(async (before, wait) => {
            await before
            await sim.forward(wait)
        }, Promise.resolve())

        expect(sim.received).toHaveLength(waits.length + 1)
        expect(valueAt(sampleBot(sim), "updates")).toEqual([])
        await sim.close()
    })
})

describe("the answer of the app to a webhook", () => {
    it.each([
        ["JSON", (chat: number) => JSON.stringify({ method: "sendMessage", chat_id: chat, text: "Dap ngay" })],
        ["a form", (chat: number) => `method=sendMessage&chat_id=${chat}&text=${encodeURIComponent("Dap ngay")}`],
        [
            "multipart",
            (chat: number) =>
                [
                    ["method", "sendMessage"],
                    ["chat_id", String(chat)],
                    ["text", "Dap ngay"],
                ]
                    .map(([name, value]) => `--x\r\ncontent-disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`)
                    .join("") + "--x--\r\n",
        ],
    ])("carries out a method the answer names as %s", async (_form, answer) => {
        const { sim, chat_id } = await build()
        sim.reply(200, answer(chat_id))

        await sim.act("messages", { profileId: "p-an", text: "Chao" })

        expect(valueAt(sampleBot(sim), "chats", 0, "messages", -1)).toMatchObject({ profileId: null, text: "Dap ngay" })
        const line = (await sim.log()).at(-1)
        expect(line).toMatchObject({ kind: "api", status: 200 })
        expect(line?.target).toMatch(/^\/bot\*{4}.{4}\/sendMessage$/)
        expect(line?.note).toContain("Carried out from the answer to a webhook")
        await sim.close()
    })

    it("does nothing with an answer that names no method, and logs one that fails", async () => {
        const { sim } = await build()
        await sim.act("messages", { profileId: "p-an", text: "Chao" })
        expect((await sim.log()).filter(({ kind }) => kind === "api")).toEqual([])

        sim.reply(200, '{"method":"sendDice"}')
        await sim.act("messages", { profileId: "p-an", text: "Chao" })

        expect((await sim.log()).at(-1)?.note).toMatch(/does not simulate the method "sendDice".*Carried out from/)
        await sim.close()
    })

    it("sends a delivery again by hand with the same bytes", async () => {
        const { sim } = await build()
        sim.reply(500)
        await sim.act("messages", { profileId: "p-an", text: "Chao" })
        sim.reply(200)

        await sim.forward(10_000)

        expect((await sim.view()).deliveries[0]).toMatchObject({ state: "delivered", scheduleIsPublished: false })
        await sim.close()
    })
})
