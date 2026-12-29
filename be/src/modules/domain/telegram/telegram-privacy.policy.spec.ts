import { Test } from "@nestjs/testing"
import { sampleChats, telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { isSeenByBot } from "./telegram-privacy.policy"

const SUBJECT: unique symbol = Symbol("telegram.privacy.policy")

/** What is under test. */
interface Subject {
    readonly isSeenByBot: typeof isSeenByBot
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { isSeenByBot } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const command = (text: string) => ({
    text,
    entities: [{ type: "bot_command", offset: 0, length: text.length }],
    replyToId: null,
})

describe("what the bot is told of", () => {
    it("is everything in a private chat and nothing where the bot is not", async () => {
        const subject = await build()
        const context = telegramContext()
        const { settings } = context
        const { chat } = sampleChats(context)
        const words = { text: "a", entities: [], replyToId: null }

        expect(subject.isSeenByBot(chat, words, settings)).toBe(true)
        expect(subject.isSeenByBot({ ...chat, botStatus: "left" }, words, settings)).toBe(false)
    })

    it("is a command with its name in any case, and a general one only after the bot wrote", async () => {
        const subject = await build()
        const context = telegramContext()
        const { settings } = context
        const { chat, group } = sampleChats(context)

        expect(subject.isSeenByBot(group, command("/a@Sample_Bot"), settings)).toBe(true)
        expect(subject.isSeenByBot(group, command("/a@other_bot"), settings)).toBe(false)
        expect(subject.isSeenByBot(group, command("/a"), settings)).toBe(false)
        expect(subject.isSeenByBot({ ...group, messages: chat.messages }, command("/a"), settings)).toBe(true)
    })
})
