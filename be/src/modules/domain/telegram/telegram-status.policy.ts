import { addMessage, chatBody } from "./telegram-chat.policy"
import { personUser } from "./telegram-identity.policy"
import { botMember } from "./telegram-lookup.policy"
import { messageBody, unixSeconds } from "./telegram-message.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import type { TelegramDeed } from "./telegram-person.policy"
import { pushUpdate } from "./telegram-update.policy"
import type { TelegramChat } from "./telegram.contracts"

/** Changes what the bot is in a chat and tells it so; null when it already was that. */
export const changeStatus = (
    context: TelegramContext,
    chat: TelegramChat,
    profileId: string,
    status: TelegramChat["botStatus"],
): string | null => {
    if (chat.botStatus === status) return null
    const old = botMember(context, chat.botStatus)
    chat.botStatus = status
    return pushUpdate(context, "my_chat_member", {
        chat: chatBody(chat, context.profiles),
        from: personUser(profileId, context.profiles),
        date: unixSeconds(context.now().toISOString()),
        old_chat_member: old,
        new_chat_member: botMember(context, status),
    }).deliveryId
}

/** Writes the line of a group that says the bot came or left; the bot reads it only when it came. */
export const noteMembership = (context: TelegramContext, chat: TelegramChat, profileId: string): TelegramDeed => {
    const isHere = chat.botStatus === "member"
    const service = isHere ? "bot-added" : "bot-removed"
    const message = addMessage(context, chat, { profileId, service, isSeen: isHere })
    const pushed = isHere ? pushUpdate(context, "message", messageBody(context, chat, message)) : null
    return {
        deliveryId: pushed?.deliveryId ?? null,
        done: { chatId: chat.id, messageId: message.id, callbackId: null, skipped: pushed?.skipped ?? null },
    }
}
