import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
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

        const state = subject.telegramSeed(NOW, sampleOpening())

        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
        const [bot] = state.bots
        expect(bot?.chats.map(({ type }) => type)).toEqual(["private", "group"])
        expect(bot?.chats[0]?.messages[1]?.buttons.map(({ id }) => id)).toEqual(["2.0.0", "2.0.1"])
        expect(bot?.chats.flatMap(({ messages }) => messages.map(({ text }) => text))).not.toContain("")
    })

    it("is a bot without chats at any other shop", async () => {
        const subject = await build()
        const content = { posts: [], conversations: [], transactions: [] }

        expect(subject.telegramSeed(NOW, { ...sampleOpening(), content }).bots).toMatchObject([
            { id: "bot-1", chats: [] },
        ])
    })

    it("takes only the conversations a shop had at Telegram", async () => {
        const subject = await build()
        const messages = [{ from: "customer" as const, text: "a", picture: null, at: "2026-01-14T03:00:00.000Z" }]
        const conversations = [
            { on: "zalo" as const, personId: "p-binh", messages },
            { on: "telegram" as const, personId: "p-an", messages },
        ]
        const content = { posts: [], conversations, transactions: [] }

        const { bots } = subject.telegramSeed(NOW, { ...sampleOpening(), content })

        expect(bots[0]?.chats.map(({ profileId, messages: said }) => [profileId, said.length])).toEqual([["p-an", 1]])
    })

    it("numbers updates from the time, so a running bot never confirmed a higher one", async () => {
        const subject = await build()

        expect(subject.telegramSeed(NOW, sampleOpening()).bots[0]?.nextUpdateId).toBe(1_768_446_000)
    })
})
