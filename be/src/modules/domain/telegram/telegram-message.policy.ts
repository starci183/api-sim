import { chatBody, type TelegramChatBody } from "./telegram-chat.policy"
import { botUser, personUser, type TelegramUser } from "./telegram-identity.policy"
import { inlineKeyboard, type TelegramInlineKeyboard } from "./telegram-markup.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import type { TelegramChat, TelegramEntity, TelegramMessage } from "./telegram.contracts"

const SECOND_MS = 1000

/** One size of a picture as the Bot API writes it. */
export interface TelegramPhotoSize {
    /** For `getFile` and for sending it again. */
    readonly file_id: string
    /** For comparing. */
    readonly file_unique_id: string
    /** In bytes. */
    readonly file_size: number
    /** In pixels. */
    readonly width: number
    /** In pixels. */
    readonly height: number
}

/** A file as the Bot API writes it. */
export interface TelegramDocumentBody {
    /** The name it was sent with. */
    readonly file_name: string
    /** Its type. */
    readonly mime_type: string
    /** For `getFile` and for sending it again. */
    readonly file_id: string
    /** For comparing. */
    readonly file_unique_id: string
    /** In bytes. */
    readonly file_size: number
}

/** A message as the Bot API writes it. */
export interface TelegramMessageBody {
    /** Unique in the chat. */
    readonly message_id: number
    /** Who wrote it. */
    readonly from: TelegramUser
    /** Where. */
    readonly chat: TelegramChatBody
    /** Unix seconds. */
    readonly date: number
    /** Unix seconds of the last change. */
    readonly edit_date?: number
    /** What it answers; that one never carries its own. */
    readonly reply_to_message?: TelegramMessageBody
    /** The words. */
    readonly text?: string
    /** Their formatting. */
    readonly entities?: ReadonlyArray<TelegramEntity>
    /** The words under a picture or a file. */
    readonly caption?: string
    /** Their formatting. */
    readonly caption_entities?: ReadonlyArray<TelegramEntity>
    /** The picture, in the one size the simulator keeps. */
    readonly photo?: ReadonlyArray<TelegramPhotoSize>
    /** The file. */
    readonly document?: TelegramDocumentBody
    /** The buttons under it. */
    readonly reply_markup?: TelegramInlineKeyboard
    /** Who came into the group. */
    readonly new_chat_members?: ReadonlyArray<TelegramUser>
    /** Who left the group. */
    readonly left_chat_member?: TelegramUser
}

/** An instant as the Bot API writes it. */
export const unixSeconds = (iso: string): number => Math.floor(Date.parse(iso) / SECOND_MS)

const wordsOf = ({ text, entities, photo, document }: TelegramMessage): Partial<TelegramMessageBody> => {
    if (text === "") return {}
    const isCaption = photo !== null || document !== null
    if (entities.length === 0) return isCaption ? { caption: text } : { text }
    return isCaption ? { caption: text, caption_entities: entities } : { text, entities }
}

const mediaOf = ({ photo, document }: TelegramMessage): Partial<TelegramMessageBody> => {
    if (photo) {
        const { fileId, uniqueId, size, width, height } = photo
        return { photo: [{ file_id: fileId, file_unique_id: uniqueId, file_size: size, width, height }] }
    }
    if (!document) return {}
    const { name, type, fileId, uniqueId, size } = document
    return {
        document: { file_name: name, mime_type: type, file_id: fileId, file_unique_id: uniqueId, file_size: size },
    }
}

const serviceOf = (message: TelegramMessage, bot: TelegramUser): Partial<TelegramMessageBody> => {
    if (message.service === null) return {}
    return message.service === "bot-added" ? { new_chat_members: [bot] } : { left_chat_member: bot }
}

/** A message as the Bot API writes it, without what it answers. */
const bareMessage = (context: TelegramContext, chat: TelegramChat, message: TelegramMessage): TelegramMessageBody => {
    const bot = botUser(context.settings)
    return {
        message_id: Number(message.id),
        from: message.profileId === null ? bot : personUser(message.profileId, context.profiles),
        chat: chatBody(chat, context.profiles),
        date: unixSeconds(message.at),
        ...(message.editedAt === null ? {} : { edit_date: unixSeconds(message.editedAt) }),
        ...wordsOf(message),
        ...mediaOf(message),
        ...serviceOf(message, bot),
        ...(message.buttons.length === 0 ? {} : { reply_markup: inlineKeyboard(message.buttons) }),
    }
}

/** A message as the Bot API writes it, with the one it answers when that is still there. */
export const messageBody = (
    context: TelegramContext,
    chat: TelegramChat,
    message: TelegramMessage,
): TelegramMessageBody => {
    const answered = chat.messages.find(({ id }) => id === message.replyToId)
    return {
        ...bareMessage(context, chat, message),
        ...(answered ? { reply_to_message: bareMessage(context, chat, answered) } : {}),
    }
}
