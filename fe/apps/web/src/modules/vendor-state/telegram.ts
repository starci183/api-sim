import { z } from "zod"
import type { TelegramStateEntity } from "./telegram-text"

/** One button under a message, as Telegram's data holds it. */
interface TelegramStateButton {
    readonly id: string
    readonly row: number
    readonly text: string
    readonly kind: "callback" | "url" | "copy" | "other"
    readonly value: string
    readonly style: "danger" | "success" | "primary" | null
}

/** A picture of a message. */
interface TelegramStatePhoto {
    readonly url: string
    readonly width: number
    readonly height: number
}

/** A file of a message; its size is in bytes. */
interface TelegramStateFile {
    readonly url: string
    readonly name: string
    readonly size: number
}

/** The message the bot wants an answer to. */
interface TelegramStateAsked {
    readonly messageId: string
    readonly placeholder: string
}

/** What the bot said it is doing, until a simulated moment. */
interface TelegramStateAction {
    readonly action: string
    readonly until: string
}

/** The buttons that stand where the keyboard would. */
interface TelegramStateBoard {
    readonly rows: ReadonlyArray<ReadonlyArray<string>>
    readonly isResized: boolean
    readonly placeholder: string
}

/** One message of a chat with a bot, as Telegram's data holds it. */
export interface TelegramStateMessage {
    readonly id: string
    readonly at: string
    readonly editedAt: string | null
    /** Who wrote it; null is the bot. */
    readonly profileId: string | null
    readonly text: string
    readonly entities: ReadonlyArray<TelegramStateEntity>
    readonly photo: TelegramStatePhoto | null
    readonly document: TelegramStateFile | null
    readonly replyToId: string | null
    readonly buttons: ReadonlyArray<TelegramStateButton>
    readonly isSeen: boolean
    /** The simulator wrote it in the place of an app. */
    readonly isSample?: boolean | undefined
}

/** One press of a button under a message, and what the app answered. */
export interface TelegramStatePress {
    readonly id: string
    readonly chatId: string
    readonly messageId: string
    readonly data: string
    /** Null while the app has not answered. */
    readonly answeredAt: string | null
    readonly text: string
    readonly isAlert: boolean
}

/** The private chat of one person with a bot, as Telegram's data holds it. */
export interface TelegramStateChat {
    readonly id: string
    readonly type: "private" | "group"
    readonly profileId: string | null
    /** `kicked`: the person blocked the bot. */
    readonly botStatus: "member" | "left" | "kicked"
    readonly keyboard: TelegramStateBoard | null
    readonly forceReply: TelegramStateAsked | null
    readonly chatAction: TelegramStateAction | null
    /** The oldest first. */
    readonly messages: ReadonlyArray<TelegramStateMessage>
}

/** What a phone reads of a bot: the chat of one person, and the presses in it, the oldest first. */
export interface TelegramStateTalk {
    /** Undefined for somebody who never opened the bot. */
    readonly chat: TelegramStateChat | undefined
    readonly presses: ReadonlyArray<TelegramStatePress>
}

const MESSAGE = z.object({
    id: z.string(),
    at: z.string(),
    editedAt: z.string().nullable(),
    profileId: z.string().nullable(),
    text: z.string(),
    entities: z.array(
        z.object({ type: z.string(), offset: z.number(), length: z.number(), url: z.string().optional() }),
    ),
    photo: z.object({ url: z.string(), width: z.number(), height: z.number() }).nullable(),
    document: z.object({ url: z.string(), name: z.string(), size: z.number() }).nullable(),
    replyToId: z.string().nullable(),
    buttons: z.array(
        z.object({
            id: z.string(),
            row: z.number(),
            text: z.string(),
            kind: z.enum(["callback", "url", "copy", "other"]),
            value: z.string(),
            style: z.enum(["danger", "success", "primary"]).nullable(),
        }),
    ),
    isSeen: z.boolean(),
    isSample: z.boolean().optional(),
})

const CHAT = z.object({
    id: z.string(),
    type: z.enum(["private", "group"]),
    profileId: z.string().nullable(),
    botStatus: z.enum(["member", "left", "kicked"]),
    keyboard: z
        .object({ rows: z.array(z.array(z.string())), isResized: z.boolean(), placeholder: z.string() })
        .nullable(),
    forceReply: z.object({ messageId: z.string(), placeholder: z.string() }).nullable(),
    chatAction: z.object({ action: z.string(), until: z.string() }).nullable(),
    messages: z.array(MESSAGE),
})

const PRESS = z.object({
    id: z.string(),
    chatId: z.string(),
    messageId: z.string(),
    data: z.string(),
    answeredAt: z.string().nullable(),
    text: z.string(),
    isAlert: z.boolean(),
})

const STATE = z.object({ bots: z.array(z.object({ chats: z.array(CHAT), callbacks: z.array(PRESS) })) })

/** The private chat of one person with the bot of a shop, in Telegram's data. */
export const telegramTalkOf = (data: unknown, profileId: string): TelegramStateTalk => {
    const bot = STATE.safeParse(data).data?.bots[0]
    const chat = bot?.chats.find((each) => each.type === "private" && each.profileId === profileId)
    return { chat, presses: bot?.callbacks.filter(({ chatId }) => chatId === chat?.id) ?? [] }
}
