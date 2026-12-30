import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type ReceivedWebhook,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import {
    sampleBot,
    sampleChatId,
    TELEGRAM_GROUP,
    telegramBot,
    valueAt,
} from "@tests/fixtures/builders/telegram.builder"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.action.policy")

/** The vendor on the simulation harness, with its bot as an app calls it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    return { sim, bot: telegramBot(sim), chat_id: sampleChatId(sim) }
}

const bodies = (received: ReadonlyArray<ReceivedWebhook>): Promise<Array<unknown>> =>
    Promise.all(received.map(({ body }): Promise<unknown> => new Response(body).json()))

const refused = (work: Promise<unknown>) =>
    expect(work).rejects.toHaveProperty(
        "code",
        expect.stringMatching(
            /^(TELEGRAM_BOT_BLOCKED|TELEGRAM_BUTTON_MISSING|TELEGRAM_BUTTON_SILENT|TELEGRAM_CHAT_MISSING|TELEGRAM_CHAT_OF_ANOTHER|TELEGRAM_GROUP_MISSING|TELEGRAM_INPUT_INVALID|TELEGRAM_NOT_STARTED|TELEGRAM_PICTURE_REFUSED|TELEGRAM_PROFILE_MISSING|TELEGRAM_REPLY_ELSEWHERE|TELEGRAM_TEXT_MISSING|TELEGRAM_TEXT_TOO_LONG)$/,
        ),
    )

afterEach(stopSimulations)

describe("a person writes", () => {
    it("reaches the bot with a text, a reply and a picture", async () => {
        const { sim, chat_id } = await build()
        await sim.act("messages", { profileId: "p-an", text: "Con ban khong?", replyToId: "2" })
        const { deliveryIds, result } = await sim.act("messages", { profileId: "p-an", image: true, text: "Mon nay" })

        expect(deliveryIds).toHaveLength(1)
        expect(result).toEqual({ chatId: String(chat_id), messageId: "5", callbackId: null, skipped: null })
        expect(await bodies(sim.received)).toMatchObject([
            {
                message: {
                    message_id: 4,
                    text: "Con ban khong?",
                    from: { id: chat_id, is_bot: false },
                    reply_to_message: { message_id: 2, from: { is_bot: true } },
                },
            },
            { message: { message_id: 5, caption: "Mon nay", photo: [{ width: 320, height: 240 }] } },
        ])
        await sim.close()
    })

    it("opens a private chat for somebody new", async () => {
        const { sim } = await build()

        await sim.act("messages", { profileId: "p-chi", text: "Chao" })

        expect(valueAt(sampleBot(sim), "chats", 2)).toMatchObject({ type: "private", profileId: "p-chi" })
        await sim.close()
    })

    it("refuses what no person could do", async () => {
        const { sim, chat_id } = await build()

        await refused(sim.act("messages", { profileId: "p-an" }))
        await refused(sim.act("messages", { profileId: "p-nobody", text: "a" }))
        await refused(sim.act("messages", { profileId: "p-an", chatId: "7", text: "a" }))
        await refused(sim.act("messages", { profileId: "p-binh", chatId: String(chat_id), text: "a" }))
        await refused(sim.act("messages", { profileId: "p-an", text: "a", replyToId: "3" }))
        await refused(sim.act("messages", { profileId: "p-an", text: "a".repeat(1025), image: true }))
        await refused(sim.act("messages", { profileId: "p-an", image: true, picture: "data:image/png;base64,AAAA" }))
        await refused(sim.act("messages", { profileId: "p-an", text: "a", colour: "red" }))
        await sim.close()
    })
})

describe("privacy mode in a group", () => {
    it("lets through commands meant for the bot, mentions and replies to it", async () => {
        const { sim, bot } = await build()
        const seen = async (text: string, replyToId?: string) => {
            const input = { profileId: "p-binh", chatId: TELEGRAM_GROUP, text, ...(replyToId ? { replyToId } : {}) }
            return valueAt((await sim.act("messages", input)).result, "skipped")
        }

        expect(await seen("Chao ca nha")).toBe("privacy")
        expect(await seen("/gio")).toBe("privacy")
        expect(await seen("/gio@another_bot")).toBe("privacy")
        expect(await seen("/gio@tiem_mau_sim_bot")).toBeNull()
        expect(await seen("Hoi @tiem_mau_sim_bot nhe")).toBeNull()
        expect(valueAt(sampleBot(sim), "chats", 1, "messages", 1, "isSeen")).toBe(false)

        const sent = await bot.call("sendMessage", { chat_id: TELEGRAM_GROUP, text: "Da" })
        expect(await seen("Cam on", String(valueAt(sent.json, "result", "message_id")))).toBeNull()
        expect(await seen("/gio")).toBeNull()
        await sim.configure({ privacyMode: "false" })
        expect(await seen("Chao ca nha")).toBeNull()
        await sim.close()
    })
})

describe("the other actions", () => {
    it("press sends a callback query with the message of the button", async () => {
        const { sim, chat_id } = await build()

        const { result } = await sim.act("press", { buttonId: "2.0.1", profileId: "p-binh" })

        expect(await bodies(sim.received)).toMatchObject([
            {
                callback_query: {
                    id: valueAt(result, "callbackId"),
                    data: "hours",
                    from: { id: chat_id },
                    message: { message_id: 2 },
                },
            },
        ])
        await refused(sim.act("press", { buttonId: "9.0.0" }))
        await sim.close()
    })

    it("press tells nothing for a button that opens an address", async () => {
        const { sim, bot, chat_id } = await build()
        const reply_markup = { inline_keyboard: [[{ text: "a", url: "https://example.test" }]] }
        await bot.call("sendMessage", { chat_id, text: "a", reply_markup })

        await refused(sim.act("press", { buttonId: "4.0.0" }))
        await sim.close()
    })
})

describe("starting, blocking and membership", () => {
    it("start sends /start with the parameter of the link", async () => {
        const { sim } = await build()

        await sim.act("start", { profileId: "p-chi", payload: "gioi-thieu" })

        expect(await bodies(sim.received)).toMatchObject([
            { message: { text: "/start gioi-thieu", entities: [{ type: "bot_command", offset: 0, length: 6 }] } },
        ])
        await sim.close()
    })

    it("block and start again tell the bot its status, once each", async () => {
        const { sim } = await build()
        await sim.act("block", { profileId: "p-an" })
        expect((await sim.act("block", { profileId: "p-an" })).result).toMatchObject({ skipped: "unchanged" })
        await refused(sim.act("messages", { profileId: "p-an", text: "a" }))
        await refused(sim.act("block", { profileId: "p-chi" }))

        const { deliveryIds } = await sim.act("start", { profileId: "p-an" })

        expect(deliveryIds).toHaveLength(2)
        expect(await bodies(sim.received)).toMatchObject([
            {
                my_chat_member: {
                    chat: { type: "private" },
                    old_chat_member: { status: "member" },
                    new_chat_member: { status: "kicked", until_date: 0, user: { is_bot: true } },
                },
            },
            { my_chat_member: { old_chat_member: { status: "kicked" }, new_chat_member: { status: "member" } } },
            { message: { text: "/start" } },
        ])
        await sim.close()
    })

    it("membership removes the bot from a group and adds it again", async () => {
        const { sim } = await build()
        const change = (isMember: boolean) =>
            sim.act("membership", { groupId: TELEGRAM_GROUP, profileId: "p-an", isMember })
        expect((await change(true)).result).toMatchObject({ skipped: "unchanged" })

        await change(false)
        const absent = await sim.act("messages", { profileId: "p-an", chatId: TELEGRAM_GROUP, text: "/gio" })
        await change(true)

        expect(absent.result).toMatchObject({ skipped: "absent" })
        expect(await bodies(sim.received)).toMatchObject([
            { my_chat_member: { new_chat_member: { status: "left" } } },
            { my_chat_member: { old_chat_member: { status: "left" }, new_chat_member: { status: "member" } } },
            { message: { new_chat_members: [{ is_bot: true, id: 7_000_000_001 }] } },
        ])
        await refused(sim.act("membership", { groupId: "1", profileId: "p-an" }))
        await sim.close()
    })
})
