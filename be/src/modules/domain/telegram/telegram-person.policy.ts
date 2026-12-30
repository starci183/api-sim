import { TelegramErrorCode } from "./errors/telegram.error"
import { readPicture } from "@modules/platform/simulation-vendor"
import { addMessage, openedChat } from "./telegram-chat.policy"
import { trimmed, withFound } from "./telegram-entity.policy"
import { keepPhoto, photoOf, samplePhoto } from "./telegram-file.policy"
import { telegramInvalid } from "./telegram-input.policy"
import { messageBody } from "./telegram-message.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import { isSeenByBot } from "./telegram-privacy.policy"
import { pushUpdate } from "./telegram-update.policy"
import type { TelegramChat, TelegramPhoto } from "./telegram.contracts"
import type { TelegramMessageBody } from "./telegram.schema"
import { TELEGRAM_CAPTION_MAX, TELEGRAM_TEXT_MAX } from "./telegram.templates"

/** What an action made, and why nothing was sent when nothing was. */
export interface TelegramDone {
    /** Where it happened. */
    readonly chatId: string
    /** The message it made or concerned. */
    readonly messageId: string | null
    /** The press it made. */
    readonly callbackId: string | null
    /** Why no webhook left; null when one did. */
    readonly skipped: "queued" | "privacy" | "absent" | "filtered" | "unchanged" | null
}

/** What an action made, and the webhook that tells of it. */
export interface TelegramDeed {
    /** The webhook, or null. */
    readonly deliveryId: string | null
    /** The answer of the action. */
    readonly done: TelegramDone
}

/** The chat a person writes in: their own private chat, or a group, where writing makes them a member. */
const writtenChat = (context: TelegramContext, { profileId, chatId }: TelegramMessageBody): TelegramChat => {
    const chat = chatId === undefined ? openedChat(context, profileId) : undefined
    const found = chat ?? context.state.chats.find((candidate) => candidate.id === chatId)
    if (!found) throw telegramInvalid("There is no such chat.", TelegramErrorCode.ChatMissing)
    if (found.type === "private" && found.profileId !== profileId)
        throw telegramInvalid("This is the private chat of somebody else.", TelegramErrorCode.ChatOfAnother)
    if (found.botStatus === "kicked")
        throw telegramInvalid(
            "This person blocks the bot. Unblock it or press Start first.",
            TelegramErrorCode.BotBlocked,
        )
    if (!found.memberIds.includes(profileId)) found.memberIds = [...found.memberIds, profileId]
    return found
}

const pictureOf = (context: TelegramContext, body: TelegramMessageBody): TelegramPhoto | null => {
    if (body.picture === undefined && body.image !== true) return null
    if (body.picture === undefined) return photoOf(context, samplePhoto(context))
    const picture = readPicture(body.picture)
    if (picture === null)
        throw telegramInvalid(
            "Send a JPEG or PNG picture of at most 1 MB as a data URL.",
            TelegramErrorCode.PictureRefused,
        )
    return photoOf(context, keepPhoto(context, Buffer.from(picture.content, "base64")))
}

/** A keyboard for one use goes away with its use, and the reply the bot asked for is given. */
const settleInput = (chat: TelegramChat, text: string): void => {
    chat.forceReply = null
    const isUsed = chat.keyboard?.rows.some((row) => row.includes(text)) ?? false
    if (isUsed && chat.keyboard?.isOneTime === true) chat.keyboard = null
}

/** A person writes: the message stands in the chat, and the bot is told when it may see it. */
export const writeMessage = (context: TelegramContext, body: TelegramMessageBody): TelegramDeed => {
    const { text, entities } = withFound(trimmed({ text: body.text ?? "", entities: [] }))
    const hasPicture = body.image === true || body.picture !== undefined
    if (text === "" && !hasPicture)
        throw telegramInvalid("Write something or send a picture.", TelegramErrorCode.TextMissing)
    const most = hasPicture ? TELEGRAM_CAPTION_MAX : TELEGRAM_TEXT_MAX
    if (text.length > most)
        throw telegramInvalid(`The text has more than ${most} characters.`, TelegramErrorCode.TextTooLong)
    const chat = writtenChat(context, body)
    const replyToId = body.replyToId ?? null
    if (replyToId !== null && !chat.messages.some(({ id }) => id === replyToId))
        throw telegramInvalid("The message to answer is not in this chat.", TelegramErrorCode.ReplyElsewhere)
    const photo = pictureOf(context, body)
    const isSeen = isSeenByBot(chat, { text, entities, replyToId }, context)
    const message = addMessage(context, chat, { profileId: body.profileId, text, entities, photo, replyToId, isSeen })
    settleInput(chat, text)
    const done = { chatId: chat.id, messageId: message.id, callbackId: null }
    if (!isSeen) {
        const skipped = chat.botStatus === "member" ? "privacy" : "absent"
        return { deliveryId: null, done: { ...done, skipped } }
    }
    const { deliveryId, skipped } = pushUpdate(context, "message", messageBody(context, chat, message))
    return { deliveryId, done: { ...done, skipped } }
}
