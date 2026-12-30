import type { TelegramBoard, TelegramDoing, TelegramKey, TelegramTalk } from "@/modules/types"
import { pageAddress } from "./telegram-text"
import type { TelegramStateMessage, TelegramStatePress, TelegramStateTalk } from "./telegram"

/** What a chat action of the documentation shows as. */
const DOING: Readonly<Record<string, TelegramDoing>> = {
    typing: "typing",
    upload_photo: "photo",
    upload_document: "file",
}

/** The buttons of a message in their rows; one that was pressed waits until the app answers. */
export const telegramKeysOf = (
    message: TelegramStateMessage,
    waiting: ReadonlyArray<TelegramStatePress>,
): ReadonlyArray<ReadonlyArray<TelegramKey>> => {
    const keyOf = (button: TelegramStateMessage["buttons"][number]): TelegramKey => ({
        id: button.id,
        text: button.text,
        kind: button.kind,
        value: button.value,
        href: button.kind === "url" ? pageAddress(button.value) : null,
        style: button.style,
        isWaiting:
            button.kind === "callback" &&
            waiting.some(({ messageId, data }) => messageId === message.id && data === button.value),
    })
    return [...new Set(message.buttons.map(({ row }) => row))].map((row) =>
        message.buttons.filter((button) => button.row === row).map((button) => keyOf(button)),
    )
}

/** What the bot is doing at the simulated moment. */
export const telegramDoingAt = (chat: TelegramStateTalk["chat"], now: string | undefined): TelegramDoing | null => {
    const action = chat?.chatAction ?? null
    if (action === null || now === undefined || Date.parse(action.until) <= Date.parse(now)) return null
    return DOING[action.action] ?? "other"
}

/** The buttons that stand where the keyboard would, each named by its place. */
export const telegramBoardOf = (chat: TelegramStateTalk["chat"]): TelegramBoard | null => {
    const keyboard = chat?.keyboard ?? null
    if (keyboard === null) return null
    return {
        rows: keyboard.rows.map((row, line) => row.map((text, column) => ({ id: `${line}.${column}`, text }))),
        isTall: !keyboard.isResized,
    }
}

/** How far the person has come with the bot. */
export const telegramStageOf = (chat: TelegramStateTalk["chat"]): TelegramTalk["stage"] => {
    if (chat === undefined || chat.messages.length === 0) return "new"
    return chat.botStatus === "kicked" ? "blocked" : "open"
}
