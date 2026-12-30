import { Test } from "@nestjs/testing"
import { sampleChats, telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { addMessage, chatParam, openedChat, privateChat, writableChat, chatBody } from "./telegram-chat.policy"

const SUBJECT: unique symbol = Symbol("telegram.chat.policy")

/** What is under test. */
interface Subject {
    readonly addMessage: typeof addMessage
    readonly chatParam: typeof chatParam
    readonly openedChat: typeof openedChat
    readonly privateChat: typeof privateChat
    readonly writableChat: typeof writableChat
    readonly chatBody: typeof chatBody
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useValue: { addMessage, chatParam, openedChat, privateChat, writableChat, chatBody } },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const files = new Map()

describe("the chats of a bot", () => {
    it("open once for each person", async () => {
        const subject = await build()
        const context = telegramContext()
        expect(subject.privateChat(context.state, "p-chi")).toBeUndefined()

        const made = subject.openedChat(context, "p-chi")

        expect(subject.openedChat(context, "p-chi")).toBe(made)
        expect(subject.chatBody(made, context.profiles)).toEqual({
            id: Number(made.id),
            first_name: "Person chi",
            username: "chi_sim",
            type: "private",
        })
    })

    it("number their messages over all chats and keep the newest two hundred", async () => {
        const subject = await build()
        const context = telegramContext()
        const { chat: first, group: second } = sampleChats(context)
        subject.addMessage(context, second, { profileId: null, text: "a" })

        for (const text of Array.from({ length: 200 }, String))
            subject.addMessage(context, first, { profileId: "p-an", text })

        expect(first.messages).toHaveLength(200)
        expect([first.messages[0]?.id, first.messages.at(-1)?.id]).toEqual(["5", "204"])
    })

    it("are named by chat_id, and refuse the bot when it is blocked or gone", async () => {
        const subject = await build()
        const context = telegramContext()
        const [chat] = context.state.chats
        const params = (id: string) => ({ values: new Map([["chat_id", id]]), files })
        expect(subject.chatParam(params(chat?.id ?? ""), context)).toBe(chat)
        expect(() => subject.chatParam(params(""), context)).toThrow()
        expect(() => subject.chatParam(params("12"), context)).toThrow()

        Object.assign(Object(chat), { botStatus: "kicked" })

        expect(() => subject.writableChat(params(chat?.id ?? ""), context)).toThrow()
    })
})
