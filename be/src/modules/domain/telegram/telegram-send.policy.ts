import { badRequest, refusal, type TelegramResult } from "./telegram-answer.policy"
import { addMessage, writableChat, type TelegramMessageDraft } from "./telegram-chat.policy"
import { documentOf, fileParam, oldPhotoOf, photoOf } from "./telegram-file.policy"
import { markupParam, placedButtons } from "./telegram-markup.policy"
import { messageBody } from "./telegram-message.policy"
import type { TelegramContext, TelegramMethodTable } from "./telegram-method.contracts"
import { jsonParam, textParam, type TelegramParams } from "./telegram-params.policy"
import { captionText, messageText } from "./telegram-text.policy"
import type { TelegramChat } from "./telegram.contracts"
import { telegramReplySchema } from "./telegram.schema"

const MINUTE_MS = 60_000
const SECOND_MS = 1000
/** The documented limit of one group. */
const GROUP_PER_MINUTE = 20
/** The documented life of a chat action. */
const ACTION_MS = 5000
const ACTIONS = new Set([
    "typing",
    "upload_photo",
    "record_video",
    "upload_video",
    "record_voice",
    "upload_voice",
    "upload_document",
    "choose_sticker",
    "find_location",
    "record_video_note",
    "upload_video_note",
])

/** Refuses a message over the limit of a group, with the seconds to wait. */
const checkRate = (context: TelegramContext, chat: TelegramChat): void => {
    if (chat.type !== "group") return
    const now = context.now().getTime()
    const recent = chat.messages.filter(
        ({ profileId, service, at }) => profileId === null && service === null && now - Date.parse(at) < MINUTE_MS,
    )
    const oldest = recent.at(-GROUP_PER_MINUTE)
    if (!oldest) return
    const seconds = Math.max(1, Math.ceil((Date.parse(oldest.at) + MINUTE_MS - now) / SECOND_MS))
    throw refusal(429, `Too Many Requests: retry after ${seconds}`, seconds)
}

const replyToId = (params: TelegramParams, chat: TelegramChat): string | null => {
    const reply = jsonParam(params, "reply_parameters", telegramReplySchema)
    if (reply === null) return null
    const id = String(reply.message_id)
    const isHere = reply.chat_id === undefined || String(reply.chat_id) === chat.id
    if (isHere && chat.messages.some((message) => message.id === id)) return id
    // the documentation: never for a reply in another chat
    if (isHere && reply.allow_sending_without_reply === true) return null
    throw badRequest("message to be replied not found")
}

/** Adds a message of the bot with its reply and its buttons, and answers it as the Bot API writes it. */
const send = (
    params: TelegramParams,
    context: TelegramContext,
    draftOf: () => Omit<TelegramMessageDraft, "profileId">,
): TelegramResult => {
    const chat = writableChat(params, context)
    checkRate(context, chat)
    const markup = markupParam(params)
    const answered = replyToId(params, chat)
    const message = addMessage(context, chat, { ...draftOf(), profileId: null, replyToId: answered })
    message.buttons = placedButtons(message.id, markup.buttons)
    if (markup.isRemoving) chat.keyboard = null
    chat.keyboard = markup.keyboard ?? chat.keyboard
    if (markup.forceReply !== null) chat.forceReply = { messageId: message.id, placeholder: markup.forceReply }
    return { result: messageBody(context, chat, message) }
}

const sendMessage = (params: TelegramParams, context: TelegramContext): TelegramResult =>
    send(params, context, () => messageText(params))

const sendPhoto = (params: TelegramParams, context: TelegramContext): TelegramResult =>
    send(params, context, () => {
        const caption = captionText(params)
        const old = oldPhotoOf(context, textParam(params, "photo"))
        return { ...caption, photo: old ?? photoOf(context, fileParam(params, context, "photo")) }
    })

const sendDocument = (params: TelegramParams, context: TelegramContext): TelegramResult =>
    send(params, context, () => {
        const caption = captionText(params)
        return { ...caption, document: documentOf(context, fileParam(params, context, "document")) }
    })

const sendChatAction = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const chat = writableChat(params, context)
    const action = textParam(params, "action")
    if (!ACTIONS.has(action)) throw badRequest("unknown action")
    chat.chatAction = { action, until: new Date(context.now().getTime() + ACTION_MS).toISOString() }
    return { result: true }
}

/** What the bot sends into a chat. */
export const TELEGRAM_SEND_METHODS: TelegramMethodTable = { sendMessage, sendPhoto, sendDocument, sendChatAction }
