import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, sampleChatId, telegramBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.vendor.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

const multipart = (fields: Readonly<Record<string, string>>, file: Buffer) => {
    const parts = Object.entries(fields).map(
        ([name, value]) => `--edge\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
    )
    const head =
        '--edge\r\nContent-Disposition: form-data; name="pic"; filename="a.png"\r\nContent-Type: image/png\r\n\r\n'
    return Buffer.concat([Buffer.from(parts.join("") + head), file, Buffer.from("\r\n--edge--\r\n")])
}

afterEach(stopSimulations)

describe("the Telegram vendor", () => {
    it("takes a method by GET and POST, in any case, from the query, a form, JSON and multipart", async () => {
        const { sim, bot, chat_id } = await build()
        const text = "Chao"
        const query = { chat_id: String(chat_id), text }
        const body = multipart({ ...query, caption: text, photo: "attach://pic" }, Buffer.from(PNG, "base64"))

        const answers = [
            await sim.call("GET", bot.path("SENDmessage"), { query }),
            await sim.call("POST", bot.path("sendMessage"), { form: query }),
            await bot.call("sendMessage", { chat_id, text }),
            await sim.call("POST", bot.path("sendPhoto"), {
                headers: { "content-type": "multipart/form-data; boundary=edge" },
                body,
            }),
        ]

        expect(answers.map(({ status }) => status)).toEqual([200, 200, 200, 200])
        expect(answers.map(({ json }) => valueAt(json, "result", "text"))).toEqual([text, text, text, undefined])
        expect(valueAt(answers[3]?.json, "result")).toMatchObject({ caption: text, photo: [{ width: 1, height: 1 }] })
        await sim.close()
    })

    it("answers an unknown method like an unknown address and says so in the log only", async () => {
        const { sim, bot } = await build()

        const answer = await bot.call("sendDice")

        expect(answer.status).toBe(404)
        expect(answer.json).toEqual({ ok: false, error_code: 404, description: "Not Found" })
        const line = (await sim.log()).at(-1)
        expect(line?.note).toContain('api-sim does not simulate the method "sendDice".')
        await sim.close()
    })

    it("refuses a wrong token, and a body that is no JSON", async () => {
        const { sim, bot } = await build()
        const wrong = await sim.call("GET", `/bot7000000001:${"wrong_".repeat(6)}/getMe`)
        const none = await sim.call("GET", "/users/getMe")
        const broken = await sim.call("POST", bot.path("getMe"), {
            headers: { "content-type": "application/json" },
            body: "{",
        })

        expect(wrong.json).toEqual({ ok: false, error_code: 401, description: "Unauthorized" })
        expect(none.json).toEqual({ ok: false, error_code: 404, description: "Not Found" })
        expect(broken.json).toMatchObject({ ok: false, error_code: 400 })
        await sim.close()
    })
})

describe("the token, the modes", () => {
    it("never shows a token in the log, in a webhook record or on the screens' delivery list", async () => {
        const { sim, bot, chat_id } = await build()
        const token = sim.settings.values.botToken ?? ""
        const other = `7000000009:${"other_".repeat(6)}`
        await bot.call("setWebhook", { url: `http://127.0.0.1:9/hook/${token}` })
        await bot.call("sendMessage", { chat_id, text: `my token is ${token}` })
        await sim.call("GET", `/bot${other}/getMe`)
        await sim.call("GET", `/bot${encodeURIComponent(token)}/getMe`)
        await sim.act("messages", { profileId: "p-an", text: "Chao" })

        const shown = JSON.stringify([await sim.log(), (await sim.view()).deliveries])

        expect(sim.received.at(-1)?.path).toBe(`/hook/${token}`)
        for (const secret of [token, encodeURIComponent(token), other, token.split(":")[1] ?? token])
            expect(shown).not.toContain(secret)
        await sim.close()
    })

    it("follows the five modes", async () => {
        const { sim, bot, chat_id } = await build()
        const write = () => sim.act("messages", { profileId: "p-an", text: "Chao" })
        await sim.setMode("duplicate", { times: 1 })
        await write()
        expect(sim.received.map(({ body }) => body)).toEqual([sim.received[1]?.body, sim.received[0]?.body])

        await sim.setMode("error", { times: 1 })
        expect((await bot.call("getMe")).json).toEqual({
            ok: false,
            error_code: 500,
            description: "Internal Server Error",
        })
        await sim.setMode("error", { times: 1, errorKind: "after" })
        expect((await bot.call("sendMessage", { chat_id, text: "Da gui" })).status).toBe(500)
        expect(valueAt(sampleBot(sim), "chats", 0, "messages", -1, "text")).toBe("Da gui")

        await sim.setMode("expired")
        expect((await bot.call("getMe")).status).toBe(401)
        expect((await bot.call("getMe")).status).toBe(401)
        await sim.setMode("slow", { times: 1 })
        expect((await bot.call("getMe")).status).toBe(200)
        await sim.close()
    })

    it("has a token of the shape bot libraries check", async () => {
        const { sim } = await build()

        expect(sim.settings.values.botToken).toMatch(/^7000000001:AAsim_[0-9a-f]{29}$/)
        await sim.close()
    })
})
