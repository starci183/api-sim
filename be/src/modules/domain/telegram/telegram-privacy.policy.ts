import { entityText } from "./telegram-entity.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import type { TelegramChat, TelegramMessage } from "./telegram.contracts"

/** What a person wrote, before it is a message. */
export type TelegramWords = Pick<TelegramMessage, "text" | "entities" | "replyToId">

/** Whether the bot is told of what a person wrote. In a group with privacy mode only commands meant for it, mentions and replies to it are. */
export const isSeenByBot = (
    chat: TelegramChat,
    words: TelegramWords,
    { shop, settings }: Pick<TelegramContext, "shop" | "settings">,
): boolean => {
    if (chat.botStatus !== "member") return false
    if (chat.type === "private" || settings.values.privacyMode !== "true") return true
    const answered = chat.messages.find(({ id }) => id === words.replyToId)
    if (answered?.profileId === null) return true
    // the documentation: a general command only reaches the bot that wrote last in the group, and here there is one bot
    const hasWritten = chat.messages.some(({ profileId, service }) => profileId === null && service === null)
    const name = `@${shop.accounts.telegram.handle}`.toLowerCase()
    return words.entities.some((entity) => {
        const text = entityText(words.text, entity).toLowerCase()
        if (entity.type === "bot_command") return text.includes("@") ? text.endsWith(name) : hasWritten
        return entity.type === "mention" && text === name
    })
}
