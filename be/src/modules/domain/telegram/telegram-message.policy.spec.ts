import { Test } from "@nestjs/testing"
import { sampleChats, telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { messageBody, unixSeconds } from "./telegram-message.policy"

const SUBJECT: unique symbol = Symbol("telegram.message.policy")

/** What is under test. */
interface Subject {
    readonly messageBody: typeof messageBody
    readonly unixSeconds: typeof unixSeconds
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { messageBody, unixSeconds } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const at = "2026-01-15T03:00:00.000Z"
const plain = {
    id: "9",
    at,
    editedAt: null,
    profileId: null,
    text: "",
    entities: [],
    photo: null,
    document: null,
    replyToId: null,
    buttons: [],
    service: null,
    isSeen: true,
}

describe("a message as the Bot API writes it", () => {
    it("carries a file with its caption and the time of its last change", async () => {
        const subject = await build()
        const context = telegramContext()
        const { chat } = sampleChats(context)
        const document = { fileId: "f", uniqueId: "u", name: "a.txt", type: "text/plain", size: 1, url: "x" }

        const body = subject.messageBody(context, chat, { ...plain, document, text: "note", editedAt: at })

        expect(body).toMatchObject({
            message_id: 9,
            edit_date: subject.unixSeconds(at),
            caption: "note",
            document: { file_id: "f", file_unique_id: "u", file_name: "a.txt", mime_type: "text/plain", file_size: 1 },
        })
        expect(body).not.toHaveProperty("text")
        expect(body).not.toHaveProperty("caption_entities")
    })

    it("carries the message it answers without the one that one answers, and none that is gone", async () => {
        const subject = await build()
        const context = telegramContext()
        const { chat } = sampleChats(context)
        chat.messages = [...chat.messages, { ...plain, id: "8", text: "a", replyToId: "1" }]

        const answer = subject.messageBody(context, chat, { ...plain, replyToId: "8" })

        expect(answer.reply_to_message?.message_id).toBe(8)
        expect(answer.reply_to_message).not.toHaveProperty("reply_to_message")
        expect(subject.messageBody(context, chat, { ...plain, replyToId: "77" })).not.toHaveProperty("reply_to_message")
    })

    it("says that the bot came or left", async () => {
        const subject = await build()
        const context = telegramContext()
        const { group } = sampleChats(context)

        expect(subject.messageBody(context, group, { ...plain, service: "bot-added" }).new_chat_members).toHaveLength(1)
        expect(subject.messageBody(context, group, { ...plain, service: "bot-removed" }).left_chat_member?.is_bot).toBe(
            true,
        )
    })
})
