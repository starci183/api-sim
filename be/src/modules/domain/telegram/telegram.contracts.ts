/** The data of the Telegram simulator, as `GET /_sim/state/telegram` gives it to the screens. Every id is a text; the Bot API writes the same ids as numbers. */

/** One stretch of formatted text. Offsets and lengths count UTF-16 code units, as the Bot API does. */
export interface TelegramEntity {
    /** The kind the Bot API names, such as `bold`, `text_link` or `bot_command`. */
    readonly type: string
    /** Where it starts. */
    readonly offset: number
    /** How long it is. */
    readonly length: number
    /** The address of a `text_link`. */
    readonly url?: string | undefined
    /** The programming language of a `pre`. */
    readonly language?: string | undefined
    /** The sticker behind a `custom_emoji`. */
    readonly custom_emoji_id?: string | undefined
    /** The instant of a `date_time`, in Unix seconds. */
    readonly unix_time?: number | undefined
    /** How a `date_time` is written, such as `wDT`. */
    readonly date_time_format?: string | undefined
}

/** One button under a message. */
export interface TelegramButton {
    /** `<message id>.<row>.<column>`: what the action `press` takes. */
    readonly id: string
    /** The row it stands in, from 0. */
    readonly row: number
    /** Its place in the row, from 0. */
    readonly column: number
    /** The label. */
    readonly text: string
    /** What pressing it does; the simulator only knows how to press a `callback`. */
    readonly kind: "callback" | "url" | "copy" | "other"
    /** The callback data, the address or the text to copy; for `other` the button's own fields as JSON. */
    readonly value: string
    /** The colour the app asked for. */
    readonly style: "danger" | "success" | "primary" | null
}

/** A picture on a message. */
export interface TelegramPhoto {
    /** What `getFile` and a later send take. */
    readonly fileId: string
    /** The same for the same file, and good for nothing but comparing. */
    readonly uniqueId: string
    /** In pixels. */
    readonly width: number
    /** In pixels. */
    readonly height: number
    /** In bytes. */
    readonly size: number
    /** Where a screen loads it from: open, without the token. */
    readonly url: string
}

/** A file on a message. */
export interface TelegramDocument {
    /** What `getFile` and a later send take. */
    readonly fileId: string
    /** The same for the same file, and good for nothing but comparing. */
    readonly uniqueId: string
    /** The name it was sent with. */
    readonly name: string
    /** Its mime type. */
    readonly type: string
    /** In bytes. */
    readonly size: number
    /** Where a screen loads it from: open, without the token. */
    readonly url: string
}

/** One message of a chat. */
export interface TelegramMessage {
    /** Unique over all chats of the bot. */
    readonly id: string
    /** The simulated ISO instant it was sent. */
    readonly at: string
    /** When the bot last changed it, or null. */
    editedAt: string | null
    /** The profile that wrote it; null for the bot. */
    readonly profileId: string | null
    /** The text, or the caption of a picture or a file. */
    text: string
    /** The formatting of `text`. */
    entities: ReadonlyArray<TelegramEntity>
    /** The picture, if it is one. */
    readonly photo: TelegramPhoto | null
    /** The file, if it is one. */
    readonly document: TelegramDocument | null
    /** The message of the same chat it answers; that one may be gone. */
    readonly replyToId: string | null
    /** The buttons under it, row after row. */
    buttons: ReadonlyArray<TelegramButton>
    /** What happened, for a line that nobody wrote. */
    readonly service: "bot-added" | "bot-removed" | null
    /** False when privacy mode or the bot's absence kept it from the bot. */
    readonly isSeen: boolean
    /** True for what the simulator wrote in the place of an app; the phone says so under it. */
    isSample?: boolean
}

/** The buttons in place of the keyboard of the phone. */
export interface TelegramReplyKeyboard {
    /** The labels, row after row; pressing one sends it as a message. */
    readonly rows: ReadonlyArray<ReadonlyArray<string>>
    /** True when the buttons are only as high as they need to be. */
    readonly isResized: boolean
    /** True when it goes away after one use. */
    readonly isOneTime: boolean
    /** True when it stays open. */
    readonly isPersistent: boolean
    /** The grey words of the input field, or an empty text. */
    readonly placeholder: string
}

/** The app wants the next message to answer one of its own. */
export interface TelegramForceReply {
    /** The message to answer. */
    readonly messageId: string
    /** The grey words of the input field, or an empty text. */
    readonly placeholder: string
}

/** What the bot says it is doing, such as `typing`. */
export interface TelegramChatAction {
    /** The word the Bot API uses. */
    readonly action: string
    /** The simulated ISO instant it stops being shown. */
    readonly until: string
}

/** One private chat or group. */
export interface TelegramChat {
    /** The person's Telegram id for a private chat, a negative number for a group. */
    readonly id: string
    /** Which of the two. */
    readonly type: "private" | "group"
    /** The title of a group; empty for a private chat, which is called by its person. */
    readonly name: string
    /** The person of a private chat; null for a group. */
    readonly profileId: string | null
    /** The profiles in it; the first of a group made it. */
    memberIds: ReadonlyArray<string>
    /** `kicked` while the person blocks the bot, `left` while the bot is not in the group. */
    botStatus: "member" | "left" | "kicked"
    /** The reply keyboard shown now. */
    keyboard: TelegramReplyKeyboard | null
    /** The reply the app asks for. */
    forceReply: TelegramForceReply | null
    /** What the bot says it is doing now. */
    chatAction: TelegramChatAction | null
    /** The oldest first; a deleted message is gone. */
    messages: Array<TelegramMessage>
}

/** One press of an inline button. */
export interface TelegramCallback {
    /** What `answerCallbackQuery` names. */
    readonly id: string
    /** The simulated ISO instant. */
    readonly at: string
    /** The chat of the button. */
    readonly chatId: string
    /** The message of the button. */
    readonly messageId: string
    /** Who pressed. */
    readonly profileId: string
    /** The data of the button. */
    readonly data: string
    /** When the bot answered; null while the button still waits. */
    answeredAt: string | null
    /** What the bot answered, or an empty text. */
    text: string
    /** True for a dialog, false for a short notice. */
    isAlert: boolean
    /** The address to open, or an empty text. */
    url: string
}

/** One command of the bot's menu. */
export interface TelegramCommand {
    /** Without the slash. */
    readonly command: string
    /** What it does. */
    readonly description: string
}

/** The commands one group of people sees. */
export interface TelegramCommandList {
    /** `default`, `all_private_chats` and so on; `chat:<id>` for one chat. */
    readonly scope: string
    /** A two-letter language, or empty for every language. */
    readonly language: string
    /** The commands. */
    readonly commands: ReadonlyArray<TelegramCommand>
}

/** One update the app has not taken yet. */
export interface TelegramWaitingUpdate {
    /** Its `update_id`. */
    readonly id: number
    /** Which field of the update is set, such as `message`. */
    readonly kind: string
    /** The simulated ISO instant it was made. */
    readonly at: string
    /** The whole update, as the app receives it. */
    readonly payload: unknown
    /** The webhook that carries it, or null while none does. */
    deliveryId: string | null
}

/** One file the app or a person sent. */
export interface TelegramFile {
    /** The `file_id`. */
    readonly id: string
    /** The `file_unique_id`. */
    readonly uniqueId: string
    /** The `file_path` under the file address of the bot. */
    readonly path: string
    /** Sent as a picture or as a file; one is never resent as the other. */
    readonly kind: "photo" | "document"
    /** The name it was sent with. */
    readonly name: string
    /** Its mime type. */
    readonly type: string
    /** In bytes. */
    readonly size: number
    /** Pixels, 0 for a file. */
    readonly width: number
    /** Pixels, 0 for a file. */
    readonly height: number
    /** The bytes in base64; empty once they were dropped to make room. */
    content: string
}

/** Why the last webhook failed. */
export interface TelegramWebhookFailure {
    /** The simulated ISO instant. */
    readonly at: string
    /** In the words `getWebhookInfo` uses. */
    readonly message: string
}

/** What the bot asked for with `setWebhook`, beside the address and the secret token, which are app settings. */
export interface TelegramWebhookState {
    /** The kinds of update the bot wants; null for Telegram's own choice. */
    allowedUpdates: ReadonlyArray<string> | null
    /** As the bot said; the simulator does not count connections. */
    maxConnections: number
    /** True when a certificate came with the address. */
    hasCertificate: boolean
    /** The newest failure, or null. */
    lastError: TelegramWebhookFailure | null
}

/** One bot with everything that is its own. Its token and webhook address are app settings, its name is the shop's at Telegram. */
export interface TelegramBot {
    /** Tells the bots of the simulator apart, whatever their tokens are. */
    readonly id: string
    /** The chats of the bot, in the order they were made. */
    chats: Array<TelegramChat>
    /** The presses of inline buttons, the oldest first. */
    callbacks: Array<TelegramCallback>
    /** The menus `setMyCommands` saved. */
    commands: ReadonlyArray<TelegramCommandList>
    /** What the bot has not taken yet, the oldest first. */
    updates: ReadonlyArray<TelegramWaitingUpdate>
    /** The newest files. */
    files: ReadonlyArray<TelegramFile>
    /** What `setWebhook` asked for. */
    webhook: TelegramWebhookState
    /** The number of the next update. */
    nextUpdateId: number
    /** The `getUpdates` that waits now; null while the app listens to nothing. */
    pollId: string | null
}

/** Everything the Telegram simulator keeps. */
export interface TelegramStore {
    /** The bots of one shop, which has one; the token in the path of a call says which one is meant. */
    readonly bots: ReadonlyArray<TelegramBot>
}
