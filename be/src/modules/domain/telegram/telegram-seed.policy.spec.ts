import { Test } from "@nestjs/testing"
import { telegramSeed } from "./telegram-seed.policy"

const SUBJECT: unique symbol = Symbol("telegram.seed.policy")
const NOW = new Date("2026-01-15T03:00:00.000Z")

/** The function under test. */
interface Subject {
    readonly telegramSeed: typeof telegramSeed
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { telegramSeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Telegram sample data", () => {
    it("has one private chat with buttons and one group, and survives JSON", async () => {
        const subject = await build()

        const state = subject.telegramSeed(NOW)

        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
        const [bot] = state.bots
        expect(bot?.chats.map(({ type }) => type)).toEqual(["private", "group"])
        expect(bot?.chats[0]?.messages[1]?.buttons.map(({ id }) => id)).toEqual(["2.0.0", "2.0.1"])
        expect(bot?.chats.flatMap(({ messages }) => messages.map(({ text }) => text))).not.toContain("")
    })

    it("numbers updates from the time, so a running bot never confirmed a higher one", async () => {
        const subject = await build()

        expect(subject.telegramSeed(NOW).bots[0]?.nextUpdateId).toBe(1_768_446_000)
    })
})
