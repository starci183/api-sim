import { PICTURE_MAX_URL_LENGTH } from "@modules/platform/simulation-vendor"
import { z } from "zod"

const ID_MAX = 200
const TEXT_MAX = 4096
const LONG_MAX = 10_000
const ROWS_MAX = 100
const LIST_MAX = 100
const ENTITIES_MAX = 1000

const id = z.string().max(ID_MAX)
const words = z.string().max(TEXT_MAX)
const long = z.string().max(LONG_MAX)
const chatId = z.union([z.number().int(), id])

/** A schema that reads a `T`. */
export type TelegramReader<T> = z.ZodType<T>

/** One stretch of formatting the app gives itself. */
export interface TelegramEntityBody {
    /** The kind. */
    readonly type: string
    /** Where it starts. */
    readonly offset: number
    /** How long it is. */
    readonly length: number
    /** The address of a `text_link`. */
    readonly url?: string | undefined
    /** The language of a `pre`. */
    readonly language?: string | undefined
    /** The sticker of a `custom_emoji`. */
    readonly custom_emoji_id?: string | undefined
    /** The instant of a `date_time`. */
    readonly unix_time?: number | undefined
    /** How a `date_time` is written. */
    readonly date_time_format?: string | undefined
}

/** The `entities` and `caption_entities` parameters. */
export const telegramEntitiesSchema: TelegramReader<Array<TelegramEntityBody>> = z
    .array(
        z.object({
            type: id,
            offset: z.number().int().nonnegative(),
            length: z.number().int().positive(),
            url: long.optional(),
            language: id.optional(),
            custom_emoji_id: id.optional(),
            unix_time: z.number().int().optional(),
            date_time_format: id.optional(),
        }),
    )
    .max(ENTITIES_MAX)

/** The `reply_parameters` parameter. */
export interface TelegramReplyBody {
    /** The message to answer. */
    readonly message_id: number
    /** Its chat, when it is another one. */
    readonly chat_id?: string | number | undefined
    /** Send without the answer when that message is gone. */
    readonly allow_sending_without_reply?: boolean | undefined
}

/** The `reply_parameters` parameter. */
export const telegramReplySchema: TelegramReader<TelegramReplyBody> = z.object({
    message_id: z.number().int(),
    chat_id: chatId.optional(),
    allow_sending_without_reply: z.boolean().optional(),
})

/** The text a button copies. */
export interface TelegramCopyBody {
    /** What lands on the clipboard. */
    readonly text: string
}

/** One button of an inline keyboard. Fields the simulator does not know are kept as they came. */
export interface TelegramInlineButtonBody {
    /** The label. */
    readonly text: string
    /** Sent to the bot when it is pressed. */
    readonly callback_data?: string | undefined
    /** Opened when it is pressed. */
    readonly url?: string | undefined
    /** Copied when it is pressed. */
    readonly copy_text?: TelegramCopyBody | undefined
    /** The colour. */
    readonly style?: "danger" | "success" | "primary" | undefined
}

const inlineButton: TelegramReader<TelegramInlineButtonBody> = z.looseObject({
    text: words,
    callback_data: long.optional(),
    url: long.optional(),
    copy_text: z.object({ text: long }).optional(),
    style: z.enum(["danger", "success", "primary"]).optional(),
})

/** One button of a reply keyboard: its label, bare or in an object. */
export interface TelegramKeyButtonBody {
    /** The label. */
    readonly text: string
}

/** The `reply_markup` parameter: at most one of the four kinds is there. */
export interface TelegramMarkupBody {
    /** Buttons under the message. */
    readonly inline_keyboard?: ReadonlyArray<ReadonlyArray<TelegramInlineButtonBody>> | undefined
    /** Buttons in place of the keyboard. */
    readonly keyboard?: ReadonlyArray<ReadonlyArray<string | TelegramKeyButtonBody>> | undefined
    /** Takes the reply keyboard away. */
    readonly remove_keyboard?: boolean | undefined
    /** Asks for a reply. */
    readonly force_reply?: boolean | undefined
    /** Keeps the reply keyboard open. */
    readonly is_persistent?: boolean | undefined
    /** Makes the buttons only as high as they need to be. */
    readonly resize_keyboard?: boolean | undefined
    /** Hides the keyboard after one use. */
    readonly one_time_keyboard?: boolean | undefined
    /** The grey words of the input field. */
    readonly input_field_placeholder?: string | undefined
}

/** The `reply_markup` parameter. */
export const telegramMarkupSchema: TelegramReader<TelegramMarkupBody> = z.object({
    inline_keyboard: z.array(z.array(inlineButton).max(LIST_MAX)).max(ROWS_MAX).optional(),
    keyboard: z
        .array(z.array(z.union([words, z.object({ text: words })])).max(LIST_MAX))
        .max(ROWS_MAX)
        .optional(),
    remove_keyboard: z.boolean().optional(),
    force_reply: z.boolean().optional(),
    is_persistent: z.boolean().optional(),
    resize_keyboard: z.boolean().optional(),
    one_time_keyboard: z.boolean().optional(),
    input_field_placeholder: id.optional(),
})

/** The `allowed_updates` parameter. */
export const telegramKindsSchema: TelegramReader<Array<string>> = z.array(id).max(LIST_MAX)

/** One command as `setMyCommands` takes it. */
export interface TelegramCommandBody {
    /** Without the slash. */
    readonly command: string
    /** What it does. */
    readonly description: string
}

/** The `commands` parameter. */
export const telegramCommandsSchema: TelegramReader<Array<TelegramCommandBody>> = z
    .array(z.object({ command: words, description: words }))
    .max(ENTITIES_MAX)

/** The `scope` parameter. */
export interface TelegramScopeBody {
    /** Which people. */
    readonly type:
        | "default"
        | "all_private_chats"
        | "all_group_chats"
        | "all_chat_administrators"
        | "chat"
        | "chat_administrators"
        | "chat_member"
    /** The chat, for the last three. */
    readonly chat_id?: string | number | undefined
    /** The person, for the last one. */
    readonly user_id?: number | undefined
}

/** The `scope` parameter. */
export const telegramScopeSchema: TelegramReader<TelegramScopeBody> = z.object({
    type: z.enum([
        "default",
        "all_private_chats",
        "all_group_chats",
        "all_chat_administrators",
        "chat",
        "chat_administrators",
        "chat_member",
    ]),
    chat_id: chatId.optional(),
    user_id: z.number().int().optional(),
})

/** The read body of `POST /_sim/telegram/messages`. */
export interface TelegramMessageBody {
    /** Who writes. */
    readonly profileId: string
    /** Where; their private chat when absent. */
    readonly chatId?: string | undefined
    /** The words, or the caption of the picture. */
    readonly text?: string | undefined
    /** The message it answers. */
    readonly replyToId?: string | undefined
    /** A picture goes with it. */
    readonly image?: boolean | undefined
    /** The person's own picture as a `data:` URL. */
    readonly picture?: string | undefined
}

/** The body of `messages`. */
export const telegramMessageSchema: TelegramReader<TelegramMessageBody> = z.strictObject({
    profileId: id.meta({ description: "The person who writes.", "x-sim-source": "profiles" }),
    chatId: id.optional().meta({
        description:
            "A group, or the person's own private chat; that private chat when absent, opened if there is none.",
        "x-sim-source": "bots.chats",
    }),
    text: words.optional().meta({ description: "The words; beside a picture its caption." }),
    replyToId: id
        .optional()
        .meta({ description: "The message of the same chat it answers.", "x-sim-source": "bots.chats.messages" }),
    image: z.boolean().optional().meta({ description: "True sends a picture.", default: false }),
    // readPicture judges its bytes
    picture: z
        .string()
        .max(PICTURE_MAX_URL_LENGTH)
        .optional()
        .meta({ description: "With image true: a JPEG or PNG as a data URL; a sample picture when absent." }),
})

/** The read body of `press`. */
export interface TelegramPressBody {
    /** The button. */
    readonly buttonId: string
    /** Who presses, in a group. */
    readonly profileId?: string | undefined
}

/** The body of `press`. */
export const telegramPressSchema: TelegramReader<TelegramPressBody> = z.strictObject({
    buttonId: id.meta({
        description: "A button under a message of the bot.",
        "x-sim-source": "bots.chats.messages.buttons",
    }),
    profileId: id
        .meta({
            description: "Who presses, in a group; in a private chat it is always the person of that chat.",
            "x-sim-source": "profiles",
        })
        .optional(),
})

/** The read body of `start`. */
export interface TelegramStartBody {
    /** Who opens the bot. */
    readonly profileId: string
    /** What the link to the bot carried. */
    readonly payload?: string | undefined
}

/** The body of `start`. */
export const telegramStartSchema: TelegramReader<TelegramStartBody> = z.strictObject({
    profileId: id.meta({ description: "The person who opens the bot and presses Start.", "x-sim-source": "profiles" }),
    payload: z
        .string()
        .max(64)
        .regex(/^[\w-]*$/)
        .optional()
        .meta({ description: "The start parameter of a link to the bot: letters, digits, _ and -, at most 64." }),
})

/** The read body of `sample-answer`. */
export interface TelegramSampleBody {
    /** The person written to. */
    readonly profileId: string
    /** The words. */
    readonly text: string
    /** The labels of buttons under it, one in a row. */
    readonly buttons?: ReadonlyArray<string> | undefined
}

/** The body of `sample-answer`. */
export const telegramSampleSchema: TelegramReader<TelegramSampleBody> = z.strictObject({
    profileId: id.meta({ description: "The person who is written to.", "x-sim-source": "profiles" }),
    text: words.min(1).meta({ description: "The words of the sample." }),
    buttons: z.array(id).max(10).optional().meta({ description: "Labels of buttons under it, one in a row." }),
})

/** The read body of `membership`. */
export interface TelegramMembershipBody {
    /** The group. */
    readonly groupId: string
    /** Who does it. */
    readonly profileId: string
    /** In the group afterwards; true when absent. */
    readonly isMember?: boolean | undefined
}

/** The body of `membership`. */
export const telegramMembershipSchema: TelegramReader<TelegramMembershipBody> = z.strictObject({
    groupId: id.meta({ description: "The group.", "x-sim-source": "bots.chats" }),
    profileId: id.meta({ description: "The person who adds or removes the bot.", "x-sim-source": "profiles" }),
    isMember: z.boolean().optional().meta({ description: "True adds the bot, false removes it.", default: true }),
})

/** The read body of `block`. */
export interface TelegramBlockBody {
    /** Who. */
    readonly profileId: string
    /** Blocked afterwards; true when absent. */
    readonly isBlocked?: boolean | undefined
}

/** The body of `block`. */
export const telegramBlockSchema: TelegramReader<TelegramBlockBody> = z.strictObject({
    profileId: id.meta({
        description: "The person who blocks the bot; their private chat must be open.",
        "x-sim-source": "profiles",
    }),
    isBlocked: z.boolean().optional().meta({ description: "True blocks, false unblocks.", default: true }),
})
