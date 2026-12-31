import { TelegramErrorCode } from "./errors/telegram.error"
import type { SimulationActionResult } from "@modules/platform/simulation-vendor"
import { addMessage, privateChat } from "./telegram-chat.policy"
import { telegramInput, telegramInvalid } from "./telegram-input.policy"
import { placedButtons } from "./telegram-markup.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import { telegramSampleSchema } from "./telegram.schema"

/**
 * The simulator writes to a person in the place of an app that is not there. No update tells of it, a press that waits is
 * answered with it, and it is refused once an app is connected: a sample must never pass for the app's own answer.
 */
export const sampleAnswer = (input: unknown, context: TelegramContext): SimulationActionResult => {
    const shape = '{"profileId": text, "text": text, "buttons"?: texts}'
    const { profileId, text, buttons = [] } = telegramInput(input, telegramSampleSchema, shape)
    const { state, settings } = context
    if (settings.webhookUrl !== "" || state.pollId !== null)
        throw telegramInvalid("An app is connected here; it answers by itself.", TelegramErrorCode.AppConnected)
    const chat = privateChat(state, profileId)
    if (!chat) throw telegramInvalid("This person has not opened the bot yet.", TelegramErrorCode.NotStarted)
    if (chat.botStatus !== "member")
        throw telegramInvalid("The bot is not in this chat now.", TelegramErrorCode.BotAway)
    const message = addMessage(context, chat, { profileId: null, text })
    message.isSample = true
    message.buttons = placedButtons(
        message.id,
        buttons.map((label, row) => ({
            row,
            column: 0,
            text: label,
            kind: "callback",
            value: `sample-${row}`,
            style: null,
        })),
    )
    for (const callback of state.callbacks)
        if (callback.profileId === profileId) callback.answeredAt ??= context.now().toISOString()
    return { deliveryIds: [], result: { chatId: chat.id, messageId: message.id } }
}
