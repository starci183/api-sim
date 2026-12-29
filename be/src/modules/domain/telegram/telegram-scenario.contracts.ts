import type { TelegramStore } from "./telegram.contracts"
import type {
    TelegramBlockBody,
    TelegramMessageBody,
    TelegramPressBody,
    TelegramSampleBody,
    TelegramStartBody,
} from "./telegram.schema"

/** The actions a story uses, each with its input. */
export interface TelegramScenarioActions {
    /** A person opens the bot and presses Start. */
    readonly start: TelegramStartBody
    /** A person writes to the bot. */
    readonly messages: TelegramMessageBody
    /** A person presses a button under a message. */
    readonly press: TelegramPressBody
    /** A person blocks or unblocks the bot. */
    readonly block: TelegramBlockBody
    /** The simulator answers in the place of an app. */
    readonly "sample-answer": TelegramSampleBody
}

/** Telegram as a story may touch it. */
export interface TelegramPlace {
    /** The vendor id. */
    readonly id: "telegram"
    /** The bot of the shop with its chats. */
    readonly state: TelegramStore
    /** What can be done. */
    readonly actions: TelegramScenarioActions
}
