import { TelegramErrorCode } from "./errors/telegram.error"
import { createHash } from "node:crypto"
import type { SimulationAction, SimulationActionResult } from "@modules/platform/simulation-vendor"
import { TELEGRAM_MESSAGES } from "./messages/telegram.messages"
import { actingBot, botContext } from "./telegram-bot.policy"
import { openedChat, privateChat } from "./telegram-chat.policy"
import { personUser } from "./telegram-identity.policy"
import { telegramInput, telegramInvalid } from "./telegram-input.policy"
import { messageBody } from "./telegram-message.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import { writeMessage, type TelegramDone } from "./telegram-person.policy"
import { sampleAnswer } from "./telegram-sample.policy"
import { changeStatus, noteMembership } from "./telegram-status.policy"
import { pushUpdate } from "./telegram-update.policy"
import type {
    TelegramButton,
    TelegramCallback,
    TelegramChat,
    TelegramMessage,
    TelegramStore,
} from "./telegram.contracts"
import {
    telegramBlockSchema,
    telegramMembershipSchema,
    telegramMessageSchema,
    telegramPressSchema,
    telegramSampleSchema,
    telegramStartSchema,
} from "./telegram.schema"
import { TELEGRAM_GROUP_ID } from "./telegram.templates"

const CALLBACKS_KEPT = 50
const CALLBACK_HEX = 24

/** A button with the message and the chat it stands in. */
interface Pressed {
    readonly chat: TelegramChat
    readonly message: TelegramMessage
    readonly button: TelegramButton
}

const answer = (ids: ReadonlyArray<string | null>, result: TelegramDone): SimulationActionResult => ({
    deliveryIds: ids.filter((id): id is string => id !== null),
    result,
})

const checkPerson = ({ profiles }: TelegramContext, profileId: string): void => {
    if (!profiles.some(({ id }) => id === profileId))
        throw telegramInvalid("There is no such profile.", TelegramErrorCode.ProfileMissing)
}

const messages = (input: unknown, context: TelegramContext) => {
    const shape =
        '{"profileId": text, "chatId"?: text, "text"?: text, "replyToId"?: text, "image"?: true or false, "picture"?: data URL}'
    const body = telegramInput(input, telegramMessageSchema, shape)
    checkPerson(context, body.profileId)
    const { deliveryId, done } = writeMessage(context, body)
    return answer([deliveryId], done)
}

const pressedButton = ({ state }: TelegramContext, buttonId: string): Pressed => {
    const found = state.chats
        .flatMap((chat) => chat.messages.map((message) => ({ chat, message })))
        .flatMap(({ chat, message }) => message.buttons.map((button) => ({ chat, message, button })))
        .find(({ button }) => button.id === buttonId)
    if (!found) throw telegramInvalid("There is no such button.", TelegramErrorCode.ButtonMissing)
    if (found.button.kind !== "callback")
        throw telegramInvalid("This button tells the bot nothing when it is pressed.", TelegramErrorCode.ButtonSilent)
    if (found.chat.botStatus !== "member")
        throw telegramInvalid("The bot is not in this chat now.", TelegramErrorCode.BotAway)
    return found
}

/** One number for one chat, the same at every press. */
const chatInstance = (chatId: string): string =>
    BigInt(`0x${createHash("sha256").update(chatId).digest("hex").slice(0, 15)}`).toString()

const press = (input: unknown, context: TelegramContext) => {
    const body = telegramInput(input, telegramPressSchema, '{"buttonId": text, "profileId"?: text}')
    const { chat, message, button } = pressedButton(context, body.buttonId)
    const profileId = chat.profileId ?? body.profileId ?? chat.memberIds[0] ?? ""
    checkPerson(context, profileId)
    if (!chat.memberIds.includes(profileId)) chat.memberIds = [...chat.memberIds, profileId]
    const callback: TelegramCallback = {
        id: BigInt(`0x${context.randomHex(CALLBACK_HEX).slice(0, 15)}`).toString(),
        at: context.now().toISOString(),
        chatId: chat.id,
        messageId: message.id,
        profileId,
        data: button.value,
        answeredAt: null,
        text: "",
        isAlert: false,
        url: "",
    }
    context.state.callbacks = [...context.state.callbacks, callback].slice(-CALLBACKS_KEPT)
    const { deliveryId, skipped } = pushUpdate(context, "callback_query", {
        id: callback.id,
        from: personUser(profileId, context.profiles),
        message: messageBody(context, chat, message),
        chat_instance: chatInstance(chat.id),
        data: button.value,
    })
    return answer([deliveryId], { chatId: chat.id, messageId: message.id, callbackId: callback.id, skipped })
}

const start = (input: unknown, context: TelegramContext) => {
    const { profileId, payload = "" } = telegramInput(
        input,
        telegramStartSchema,
        '{"profileId": text, "payload"?: letters, digits, _ and -, at most 64}',
    )
    checkPerson(context, profileId)
    const back = changeStatus(context, openedChat(context, profileId), profileId, "member")
    const { deliveryId, done } = writeMessage(context, { profileId, text: `/start ${payload}` })
    return answer([back, deliveryId], done)
}

const membership = (input: unknown, context: TelegramContext) => {
    const body = telegramInput(
        input,
        telegramMembershipSchema,
        '{"groupId": text, "profileId": text, "isMember"?: true or false}',
    )
    const { groupId, profileId, isMember = true } = body
    checkPerson(context, profileId)
    const chat = context.state.chats.find(({ id, type }) => id === groupId && type === "group")
    if (!chat) throw telegramInvalid("There is no such group.", TelegramErrorCode.GroupMissing)
    if ((chat.botStatus === "member") === isMember)
        return answer([], { chatId: chat.id, messageId: null, callbackId: null, skipped: "unchanged" })
    if (!chat.memberIds.includes(profileId)) chat.memberIds = [...chat.memberIds, profileId]
    const told = changeStatus(context, chat, profileId, isMember ? "member" : "left")
    const { deliveryId, done } = noteMembership(context, chat, profileId)
    const skipped = context.settings.webhookUrl === "" ? "queued" : done.skipped
    return answer([told, deliveryId], { ...done, skipped })
}

const block = (input: unknown, context: TelegramContext) => {
    const shape = '{"profileId": text, "isBlocked"?: true or false}'
    const { profileId, isBlocked = true } = telegramInput(input, telegramBlockSchema, shape)
    checkPerson(context, profileId)
    const chat = privateChat(context.state, profileId)
    if (!chat) throw telegramInvalid("This person has not opened the bot yet.", TelegramErrorCode.NotStarted)
    const done = { chatId: chat.id, messageId: null, callbackId: null }
    if ((chat.botStatus === "kicked") === isBlocked) return answer([], { ...done, skipped: "unchanged" })
    const told = changeStatus(context, chat, profileId, isBlocked ? "kicked" : "member")
    const isQueued = context.settings.webhookUrl === ""
    const skipped = isQueued ? "queued" : "filtered"
    return answer([told], { ...done, skipped: told === null ? skipped : null })
}

/** One action at one bot. */
type BotDeed = (input: unknown, context: TelegramContext) => SimulationActionResult

/** The same action for the engine, at the bot it is about. */
const atBot =
    (deed: BotDeed): SimulationAction<TelegramStore>["run"] =>
    (input, context) => {
        const bot = actingBot(context)
        if (!bot) throw telegramInvalid("There is no bot.", TelegramErrorCode.BotMissing)
        return deed(input, botContext(context, bot))
    }

/** What a person does at Telegram. */
export const TELEGRAM_ACTIONS: ReadonlyArray<SimulationAction<TelegramStore>> = [
    {
        name: "messages",
        summary: "A person writes to the bot, in private or in a group.",
        input: telegramMessageSchema,
        example: { profileId: "p-an", text: TELEGRAM_MESSAGES.vi["example.message"] ?? "" },
        run: atBot(messages),
    },
    {
        name: "press",
        summary: "A person presses an inline button under a message of the bot.",
        input: telegramPressSchema,
        example: { buttonId: "2.0.0", profileId: "p-an" },
        run: atBot(press),
    },
    {
        name: "start",
        summary: "A person opens the bot and presses Start.",
        input: telegramStartSchema,
        example: { profileId: "p-chi" },
        run: atBot(start),
    },
    {
        name: "membership",
        summary: "A person adds the bot to a group or removes it.",
        input: telegramMembershipSchema,
        example: { groupId: TELEGRAM_GROUP_ID, profileId: "p-an", isMember: false },
        run: atBot(membership),
    },
    {
        name: "block",
        summary: "A person blocks or unblocks the bot.",
        input: telegramBlockSchema,
        example: { profileId: "p-an", isBlocked: true },
        run: atBot(block),
    },
    {
        name: "sample-answer",
        summary:
            "The simulator writes a sample answer to a person in the place of an app; only while no app is connected.",
        input: telegramSampleSchema,
        example: { profileId: "p-an", text: TELEGRAM_MESSAGES.vi["example.sample"] ?? "" },
        run: atBot(sampleAnswer),
    },
]
