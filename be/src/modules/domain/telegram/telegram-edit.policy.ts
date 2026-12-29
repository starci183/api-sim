import { badRequest, type TelegramResult } from "./telegram-answer.policy"
import { writableChat } from "./telegram-chat.policy"
import { markupParam, placedButtons } from "./telegram-markup.policy"
import { messageBody } from "./telegram-message.policy"
import type { TelegramContext, TelegramMethodTable } from "./telegram-method.contracts"
import { flagParam, textParam, type TelegramParams } from "./telegram-params.policy"
import { messageText } from "./telegram-text.policy"
import type { TelegramChat, TelegramMessage } from "./telegram.contracts"

/** The documented age after which the bot cannot delete a message. */
const DELETABLE_MS = 48 * 3_600_000
const NOTICE_MAX = 200

/** A message and the chat it stands in. */
interface Found {
    readonly chat: TelegramChat
    readonly message: TelegramMessage
}

const foundMessage = (params: TelegramParams, context: TelegramContext, missing: string): Found => {
    const chat = writableChat(params, context)
    const id = textParam(params, "message_id").trim()
    const message = chat.messages.find((candidate) => candidate.id === id)
    if (!message) throw badRequest(missing)
    return { chat, message }
}

const editable = (params: TelegramParams, context: TelegramContext): Found => {
    const found = foundMessage(params, context, "message to edit not found")
    if (found.message.profileId !== null || found.message.service !== null) throw badRequest("message can't be edited")
    return found
}

/** Changes a message of the bot. */
const change = (
    context: TelegramContext,
    { chat, message }: Found,
    next: Partial<Pick<TelegramMessage, "text" | "entities" | "buttons">>,
): TelegramResult => {
    Object.assign(message, next, { editedAt: context.now().toISOString() })
    return { result: messageBody(context, chat, message) }
}

const editMessageText = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const found = editable(params, context)
    if (found.message.photo !== null || found.message.document !== null)
        throw badRequest("there is no text in the message to edit")
    const { text, entities } = messageText(params)
    // without a keyboard in the call the buttons go away
    const buttons = placedButtons(found.message.id, markupParam(params).buttons)
    return change(context, found, { text, entities, buttons })
}

const editMessageReplyMarkup = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const found = editable(params, context)
    return change(context, found, { buttons: placedButtons(found.message.id, markupParam(params).buttons) })
}

const deleteMessage = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const { chat, message } = foundMessage(params, context, "message to delete not found")
    const isOld = context.now().getTime() - Date.parse(message.at) > DELETABLE_MS
    // in a group the bot is no administrator, so it deletes only what it wrote
    const isForeign = chat.type === "group" && message.profileId !== null
    if (isOld || isForeign) throw badRequest("message can't be deleted")
    chat.messages = chat.messages.filter((candidate) => candidate !== message)
    if (chat.forceReply?.messageId === message.id) chat.forceReply = null
    return { result: true }
}

const answerCallbackQuery = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const id = textParam(params, "callback_query_id")
    const callback = context.state.callbacks.find((candidate) => candidate.id === id)
    if (!callback) throw badRequest("callback query not found")
    const text = textParam(params, "text")
    if (text.length > NOTICE_MAX) throw badRequest("the text of the notification is longer than 200 characters")
    callback.answeredAt = context.now().toISOString()
    callback.text = text
    callback.isAlert = flagParam(params, "show_alert")
    callback.url = textParam(params, "url")
    return { result: true }
}

/** What the bot changes after it was sent, and its answer to a press. */
export const TELEGRAM_EDIT_METHODS: TelegramMethodTable = {
    editMessageText,
    editMessageReplyMarkup,
    deleteMessage,
    answerCallbackQuery,
}
