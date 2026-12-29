import { Test } from "@nestjs/testing"
import { telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { writeMessage } from "./telegram-person.policy"

const SUBJECT: unique symbol = Symbol("telegram.person.policy")

/** What is under test. */
interface Subject {
    readonly writeMessage: typeof writeMessage
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { writeMessage } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("a person writing", () => {
    it("joins a group by writing in it, and is kept from the bot by privacy mode", async () => {
        const subject = await build()
        const context = telegramContext({
            profiles: [{ id: "p-new", name: "New", email: "new@example.test", phone: "84900000009", color: "teal" }],
        })
        const [, group] = context.state.chats

        const { done } = subject.writeMessage(context, { profileId: "p-new", chatId: group?.id, text: "hello" })

        expect(done.skipped).toBe("privacy")
        expect(group?.memberIds).toContain("p-new")
        expect(context.state.updates).toEqual([])
    })

    it("answers the reply the bot asked for", async () => {
        const subject = await build()
        const context = telegramContext()
        const [chat] = context.state.chats
        Object.assign(Object(chat), { forceReply: { messageId: "2", placeholder: "" } })

        const { done } = subject.writeMessage(context, { profileId: "p-an", text: "An", replyToId: "2" })

        expect(done).toEqual({ chatId: chat?.id, messageId: "4", callbackId: null, skipped: "queued" })
        expect(chat?.forceReply).toBeNull()
    })
})
